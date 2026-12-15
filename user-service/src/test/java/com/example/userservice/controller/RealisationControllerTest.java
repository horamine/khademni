package com.example.userservice.controller;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class RealisationControllerTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;

    private Freelancer owner;
    private String ownerToken;

    @BeforeEach
    void setUp() {
        owner = TestUsers.freelancer(userRepository, "Yasmine");
        ownerToken = TestUsers.bearer(jwtService, owner);
    }

    private String url() {
        return "/api/freelancers/" + owner.getId() + "/realisations";
    }

    private org.springframework.test.web.servlet.ResultActions create(String token, String title) throws Exception {
        return mockMvc.perform(post(url())
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"" + title + "\",\"description\":\"Site vitrine\",\"link\":\"https://exemple.tn\"}"));
    }

    @Test
    void ownerAddsUpToSixRealisations() throws Exception {
        for (int i = 1; i <= 6; i++) {
            create(ownerToken, "Projet " + i).andExpect(status().isOk());
        }
        create(ownerToken, "Projet 7")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REALISATION_LIMIT_REACHED"));
        mockMvc.perform(get(url()).header("Authorization", ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6))
                .andExpect(jsonPath("$[0].title").value("Projet 1"));
    }

    @Test
    void anotherFreelancerCannotAddOrDelete() throws Exception {
        Freelancer other = TestUsers.freelancer(userRepository, "Karim");
        String otherToken = TestUsers.bearer(jwtService, other);
        create(otherToken, "Intrus")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PROFILE_NOT_OWNED"));

        String body = create(ownerToken, "Mon projet").andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(body.replaceAll(".*\"id\":([0-9]+).*", "$1"));
        mockMvc.perform(delete(url() + "/" + id).header("Authorization", otherToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete(url() + "/" + id).header("Authorization", ownerToken))
                .andExpect(status().isNoContent());
    }

    @Test
    void titleIsRequiredAndLinkMustBeAWebAddress() throws Exception {
        mockMvc.perform(post(url()).header("Authorization", ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post(url()).header("Authorization", ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Ok\",\"link\":\"javascript:alert(1)\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void aRealisationIsToldWithItsObjectiveWhatWasDoneAndItsResult() throws Exception {
        mockMvc.perform(post(url()).header("Authorization", ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Boutique Zitouna\",\"objective\":\"Vendre en ligne avant l'Aïd\","
                                + "\"description\":\"Catalogue, panier et paiement à la livraison\","
                                + "\"result\":\"120 commandes le premier mois\",\"link\":\"https://zitouna.tn\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.objective").value("Vendre en ligne avant l'Aïd"))
                .andExpect(jsonPath("$.result").value("120 commandes le premier mois"))
                .andExpect(jsonPath("$.captureUrls.length()").value(0))
                // Without a screenshot, the story is not complete yet
                .andExpect(jsonPath("$.contextComplete").value(false));
        mockMvc.perform(get("/api/freelancers/" + owner.getId() + "/completion").header("Authorization", ownerToken))
                .andExpect(jsonPath("$.missing").value(org.hamcrest.Matchers.hasItem("REALISATION_CONTEXT")))
                .andExpect(jsonPath("$.missing").value(org.hamcrest.Matchers.not(org.hamcrest.Matchers.hasItem("REALISATIONS"))));
    }
}
