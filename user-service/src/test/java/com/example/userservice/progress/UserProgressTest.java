package com.example.userservice.progress;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The guide remembers, per user and on the server, what was already seen. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class UserProgressTest {

    private static final String URL = "/api/users/me/progress";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;

    private String token;

    @BeforeEach
    void setUp() {
        Freelancer yasmine = TestUsers.freelancer(userRepository, "Yasmine");
        token = TestUsers.bearer(jwtService, yasmine);
    }

    @Test
    void aSeenTourIsRememberedOnceAndOnlyForItsUser() throws Exception {
        mockMvc.perform(get(URL).header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(put(URL + "/tour.freelancer-dashboard").header("Authorization", token))
                .andExpect(status().isOk());
        mockMvc.perform(put(URL + "/tour.freelancer-dashboard").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(get(URL).header("Authorization", token))
                .andExpect(jsonPath("$[0]").value("tour.freelancer-dashboard"));

        String other = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Karim"));
        mockMvc.perform(get(URL).header("Authorization", other))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void keysAreShortAndPlain() throws Exception {
        mockMvc.perform(put(URL + "/Tour Accueil").header("Authorization", token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PROGRESS_KEY_INVALID"));
        mockMvc.perform(put(URL + "/" + "a".repeat(65)).header("Authorization", token))
                .andExpect(status().isBadRequest());
    }

    @Test
    void anonymousVisitorsHaveNoProgress() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isForbidden());
    }
}
