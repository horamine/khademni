package com.freelance.projectservice.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The reviews of a freelancer are part of the public profile: readable without an account. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class PublicReviewsTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void reviewsOfAFreelancerAreReadableWithoutAccount() throws Exception {
        mockMvc.perform(get("/api/ratings/freelancer/42")).andExpect(status().isOk());
        mockMvc.perform(get("/api/ratings/freelancer/42/average")).andExpect(status().isOk());
        mockMvc.perform(get("/api/ratings/contract/1")).andExpect(status().isForbidden());
    }
}
