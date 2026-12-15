package com.example.userservice.escale;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.User;
import com.example.userservice.escale.entity.Escale;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Point 4: « Ça m'inspire », visible only to the author; the admin hides an escale or puts one « à la une ». */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class InspirationAndModerationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private ApplicationContext context;

    private EscaleData data;
    private Freelancer amel;
    private Escale escale;

    @BeforeEach
    void setUp() {
        data = new EscaleData(context);
        data.reset();
        amel = data.member("Amel");
        escale = data.escale(amel, EscaleData.REQUEST);
    }

    private String token(User user) {
        return TestUsers.bearer(jwtService, user);
    }

    private ResultActions inspire(User user) throws Exception {
        return mockMvc.perform(put("/api/escales/" + escale.getId() + "/inspiration").header("Authorization", token(user)));
    }

    private ResultActions flag(String what, boolean value, User user) throws Exception {
        return mockMvc.perform(put("/api/escales/" + escale.getId() + "/" + what).header("Authorization", token(user))
                .contentType(MediaType.APPLICATION_JSON).content("{\"value\":" + value + "}"));
    }

    @Test
    void onlyTheAuthorSeesHowManyPeopleWereInspired() throws Exception {
        Freelancer sami = data.member("Sami");
        Freelancer ines = data.member("Ines");
        inspire(sami).andExpect(status().isOk())
                .andExpect(jsonPath("$.inspiredByMe").value(true))
                .andExpect(jsonPath("$.inspiredCount").doesNotExist());
        inspire(sami).andExpect(status().isOk()); // idempotent
        inspire(ines).andExpect(status().isOk());

        // Readers never see a number, the author does
        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(ines)))
                .andExpect(jsonPath("$.items[0].escale.inspiredByMe").value(true))
                .andExpect(jsonPath("$.items[0].escale.inspiredCount").doesNotExist());
        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(amel)))
                .andExpect(jsonPath("$.items[0].escale.inspiredCount").value(2))
                .andExpect(jsonPath("$.items[0].escale.inspiredByMe").value(false));

        mockMvc.perform(delete("/api/escales/" + escale.getId() + "/inspiration").header("Authorization", token(ines)))
                .andExpect(jsonPath("$.inspiredByMe").value(false));
        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(amel)))
                .andExpect(jsonPath("$.items[0].escale.inspiredCount").value(1));
    }

    @Test
    void noInspirationOnOnesOwnEscaleNorWithoutMembershipCard() throws Exception {
        inspire(amel).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ESCALE_OWN_INSPIRATION"));
        inspire(TestUsers.freelancer(userRepository, "Nour")).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_A_MEMBER"));
        inspire(TestUsers.client(userRepository, "Rania", "Sfax Digital")).andExpect(status().isForbidden());
    }

    @Test
    void aHiddenEscaleLeavesTheFeedOfEveryoneButTheAdmin() throws Exception {
        User admin = TestUsers.admin(userRepository, "Admin");
        Freelancer sami = data.member("Sami");
        flag("hidden", true, sami).andExpect(status().isForbidden());
        flag("hidden", true, amel).andExpect(status().isForbidden());

        flag("hidden", true, admin).andExpect(status().isOk()).andExpect(jsonPath("$.hidden").value(true));
        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(sami)))
                .andExpect(jsonPath("$.items", hasSize(0)));
        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(amel)))
                .andExpect(jsonPath("$.items", hasSize(0)));
        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(admin)))
                .andExpect(jsonPath("$.items[0].escale.hidden").value(true));
        // Nobody is inspired by a hidden escale
        inspire(sami).andExpect(status().isNotFound());

        flag("hidden", false, admin).andExpect(jsonPath("$.hidden").value(false));
        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(sami)))
                .andExpect(jsonPath("$.items", hasSize(1)));
    }

    @Test
    void oneEscaleAtATimeIsFeaturedAtTheTopOfTheFeed() throws Exception {
        User admin = TestUsers.admin(userRepository, "Admin");
        Escale other = data.escale(data.member("Sami"), "une application de réservation pour un hammam de Tunis");
        flag("featured", true, amel).andExpect(status().isForbidden());
        flag("featured", true, admin).andExpect(jsonPath("$.featured").value(true));

        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(amel)))
                .andExpect(jsonPath("$.featured.id").value(escale.getId()))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].escale.id").value(other.getId()));

        // Featuring another one takes the first off « la une »
        mockMvc.perform(put("/api/escales/" + other.getId() + "/featured").header("Authorization", token(admin))
                .contentType(MediaType.APPLICATION_JSON).content("{\"value\":true}")).andExpect(status().isOk());
        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(amel)))
                .andExpect(jsonPath("$.featured.id").value(other.getId()))
                .andExpect(jsonPath("$.items[0].escale.id").value(escale.getId()));

        // Hiding the featured escale takes it off « la une »; a hidden escale cannot be featured
        mockMvc.perform(put("/api/escales/" + other.getId() + "/hidden").header("Authorization", token(admin))
                .contentType(MediaType.APPLICATION_JSON).content("{\"value\":true}"))
                .andExpect(jsonPath("$.featured").value(false));
        mockMvc.perform(put("/api/escales/" + other.getId() + "/featured").header("Authorization", token(admin))
                .contentType(MediaType.APPLICATION_JSON).content("{\"value\":true}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ESCALE_HIDDEN"));
        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(amel)))
                .andExpect(jsonPath("$.featured").doesNotExist());
    }
}
