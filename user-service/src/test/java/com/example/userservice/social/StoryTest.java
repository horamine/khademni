package com.example.userservice.social;

import com.example.userservice.entity.Client;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The stories of the home page: who used Khademni in the last 24 hours. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class StoryTest {

    @Autowired
    MockMvc mockMvc;
    @Autowired
    UserRepository userRepository;
    @Autowired
    JwtService jwtService;
    @Autowired
    ApplicationContext context;

    Freelancer reader;
    String readerToken;

    @BeforeEach
    void setUp() {
        new SocialData(context).reset();
        // Nobody else counts as active: the other test classes share the database
        userRepository.findAll().forEach(u -> {
            u.setLastActiveAt(null);
            userRepository.save(u);
        });
        reader = TestUsers.freelancer(userRepository, "Salma Ben Ali");
        readerToken = TestUsers.bearer(jwtService, reader);
    }

    private <T extends User> T activeAgo(T user, long minutes) {
        user.setLastActiveAt(LocalDateTime.now().minusMinutes(minutes));
        return userRepository.save(user);
    }

    @Test
    void aSignedInRequestRecordsTheLastUseAtMostEveryFiveMinutes() throws Exception {
        Freelancer aziz = TestUsers.freelancer(userRepository, "Aziz Khelifi");
        String token = TestUsers.bearer(jwtService, aziz);
        mockMvc.perform(get("/api/feed").header("Authorization", token)).andExpect(status().isOk());
        LocalDateTime first = userRepository.findById(aziz.getId()).orElseThrow().getLastActiveAt();
        assertThat(first).isCloseTo(LocalDateTime.now(), within());

        // Pushed back by hand: a second request within 5 minutes does not write again
        activeAgo(userRepository.findById(aziz.getId()).orElseThrow(), 3);
        LocalDateTime pushedBack = userRepository.findById(aziz.getId()).orElseThrow().getLastActiveAt();
        mockMvc.perform(get("/api/feed").header("Authorization", token));
        assertThat(userRepository.findById(aziz.getId()).orElseThrow().getLastActiveAt())
                .isCloseTo(pushedBack, within());

        // A visitor leaves no trace
        mockMvc.perform(get("/api/feed")).andExpect(status().isOk());
    }

    private static org.assertj.core.data.TemporalUnitOffset within() {
        return org.assertj.core.api.Assertions.within(2, ChronoUnit.SECONDS);
    }

    @Test
    void showsWhoSailedTodayTheFollowedFirstNeverTheReaderNorAnAdmin() throws Exception {
        Freelancer yasmine = activeAgo(TestUsers.freelancer(userRepository, "Yasmine Trabelsi"), 30);
        Client zitouna = activeAgo(TestUsers.client(userRepository, "Leila Ben Ali", "Zitouna Oils"), 120);
        Freelancer yesterday = activeAgo(TestUsers.freelancer(userRepository, "Hier soir"), 25 * 60);
        activeAgo(TestUsers.admin(userRepository, "Admin du phare"), 1);
        activeAgo(reader, 0);
        mockMvc.perform(put("/api/follows/" + zitouna.getId()).header("Authorization", readerToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/feed/stories").header("Authorization", readerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                // Followed first, though less recent
                .andExpect(jsonPath("$[0].author.id").value(zitouna.getId()))
                .andExpect(jsonPath("$[0].author.headline").value("Zitouna Oils"))
                .andExpect(jsonPath("$[0].following").value(true))
                .andExpect(jsonPath("$[1].author.id").value(yasmine.getId()))
                .andExpect(jsonPath("$[1].following").value(false))
                .andExpect(jsonPath("$[*].author.id", not(hasItem(yesterday.getId().intValue()))))
                .andExpect(jsonPath("$[*].author.id", not(hasItem(reader.getId().intValue()))));
    }

    @Test
    void storiesAreForSignedInPeople() throws Exception {
        mockMvc.perform(get("/api/feed/stories")).andExpect(status().isForbidden());
    }
}
