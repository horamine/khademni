package com.example.userservice.controller;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Role;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class FreelancerProfileTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;

    private Freelancer owner;
    private Freelancer other;

    @BeforeEach
    void setUp() {
        owner = freelancer("Yasmine");
        other = freelancer("Karim");
    }

    private Freelancer freelancer(String name) {
        Freelancer f = new Freelancer();
        f.setName(name);
        f.setEmail(name.toLowerCase() + "-" + UUID.randomUUID() + "@khademni.test");
        f.setPassword("x");
        f.setRole(Role.FREELANCER);
        return userRepository.save(f);
    }

    private String bearer(Freelancer f) {
        return "Bearer " + jwtService.generateToken(f.getEmail(), "FREELANCER", f.getId(), f.getName());
    }

    private static final String FULL_PROFILE = """
            {"name":"Yasmine B.","bio":"Je crée des sites.","city":"SFAX","jobTitle":"Développeuse web",
             "skills":["Angular"," Angular ","Spring",""],"dailyRate":250,"availabilityStatus":"AVAILABLE",
             "githubUrl":"https://github.com/yasmine","behanceUrl":"","linkedinUrl":null,"websiteUrl":"https://yasmine.tn"}
            """;

    @Test
    void ownerUpdatesTheRichProfile() throws Exception {
        mockMvc.perform(put("/api/freelancers/" + owner.getId())
                        .header("Authorization", bearer(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(FULL_PROFILE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.city").value("SFAX"))
                .andExpect(jsonPath("$.dailyRate").value(250))
                .andExpect(jsonPath("$.availabilityStatus").value("AVAILABLE"))
                .andExpect(jsonPath("$.skills.length()").value(2))
                .andExpect(jsonPath("$.behanceUrl").doesNotExist())
                .andExpect(jsonPath("$.photoFile").doesNotExist())
                .andExpect(jsonPath("$.email").value(owner.getEmail()));
    }

    @Test
    void anotherFreelancerCannotUpdateTheProfile() throws Exception {
        mockMvc.perform(put("/api/freelancers/" + owner.getId())
                        .header("Authorization", bearer(other))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(FULL_PROFILE))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PROFILE_NOT_OWNED"));
    }

    @Test
    void adminCanUpdateTheProfile() throws Exception {
        String admin = "Bearer " + jwtService.generateToken("admin@khademni.test", "ADMIN", 999L, "Admin");
        mockMvc.perform(put("/api/freelancers/" + owner.getId())
                        .header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(FULL_PROFILE))
                .andExpect(status().isOk());
    }

    @Test
    void anonymousCannotUpdateTheProfile() throws Exception {
        mockMvc.perform(put("/api/freelancers/" + owner.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(FULL_PROFILE))
                .andExpect(status().isForbidden());
    }

    @Test
    void bioLongerThan1000CharactersIsRejected() throws Exception {
        String body = "{\"name\":\"Yasmine\",\"bio\":\"" + "a".repeat(1001) + "\"}";
        mockMvc.perform(put("/api/freelancers/" + owner.getId())
                        .header("Authorization", bearer(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
    }

    @Test
    void linksMustBeWebAddresses() throws Exception {
        String body = "{\"name\":\"Yasmine\",\"githubUrl\":\"javascript:alert(1)\"}";
        mockMvc.perform(put("/api/freelancers/" + owner.getId())
                        .header("Authorization", bearer(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void unknownGovernorateIsRejected() throws Exception {
        String body = "{\"name\":\"Yasmine\",\"city\":\"PARIS\"}";
        mockMvc.perform(put("/api/freelancers/" + owner.getId())
                        .header("Authorization", bearer(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void completionListsWhatIsMissing() throws Exception {
        mockMvc.perform(get("/api/freelancers/" + owner.getId() + "/completion")
                        .header("Authorization", bearer(owner)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.percent").value(0))
                .andExpect(jsonPath("$.missing[0]").value("PHOTO"))
                .andExpect(jsonPath("$.missing.length()").value(10));
    }
}
