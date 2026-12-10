package com.example.userservice.controller;

import com.example.userservice.entity.Client;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class RatingSummaryTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;

    @Test
    void onlyProjectServiceSetsTheRatingCopy() throws Exception {
        Freelancer freelancer = TestUsers.freelancer(userRepository, "Yasmine");
        String url = "/api/freelancers/" + freelancer.getId() + "/rating-summary";
        String body = "{\"average\":4.25,\"count\":4}";

        // The freelancer cannot give themself a rating
        mockMvc.perform(put(url).header("Authorization", TestUsers.bearer(jwtService, freelancer))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());

        String service = "Bearer " + jwtService.generateToken("project-service", "SERVICE", null, null);
        mockMvc.perform(put(url).header("Authorization", service)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/freelancers/" + freelancer.getId())
                        .header("Authorization", TestUsers.bearer(jwtService, freelancer)))
                .andExpect(jsonPath("$.ratingAverage").value(4.3))
                .andExpect(jsonPath("$.ratingCount").value(4));
    }

    @Test
    void companiesShowTheCompanyNameOrThePersonName() throws Exception {
        Client withCompany = TestUsers.client(userRepository, "Lina", "Sfax Digital");
        Client withoutCompany = TestUsers.client(userRepository, "Sami", " ");
        mockMvc.perform(get("/api/users/companies")
                        .param("ids", withCompany.getId() + "," + withoutCompany.getId())
                        .header("Authorization", TestUsers.bearer(jwtService, withCompany)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$['" + withCompany.getId() + "']").value("Sfax Digital"))
                .andExpect(jsonPath("$['" + withoutCompany.getId() + "']").value("Sami"));
    }
}
