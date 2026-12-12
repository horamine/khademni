package com.freelance.projectservice.controller;

import com.freelance.projectservice.entity.NotificationType;
import com.freelance.projectservice.repository.NotificationRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static com.freelance.projectservice.security.TestTokens.bearer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** user-service creates the selection notifications through the internal endpoint (role SERVICE only). */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class InternalNotificationTest {

    private static final long FREELANCER = 7700L;

    @Autowired
    MockMvc mockMvc;
    @Autowired
    NotificationRepository notificationRepository;

    private static String body(String type) {
        return "{\"userId\":" + FREELANCER + ",\"type\":\"" + type
                + "\",\"link\":\"/freelancer/selection/dossiers/3\",\"title\":\"Djerba\"}";
    }

    @Test
    void theSelectionNotifiesTheFreelancerWithALinkToTheDossier() throws Exception {
        mockMvc.perform(post("/api/notifications/internal").header(HttpHeaders.AUTHORIZATION, bearer(0, "SERVICE"))
                        .contentType(MediaType.APPLICATION_JSON).content(body("ADMISSION_NOT_YET")))
                .andExpect(status().isAccepted());

        assertThat(notificationRepository.findAll()).anySatisfy(n -> {
            assertThat(n.getUserId()).isEqualTo(FREELANCER);
            assertThat(n.getType()).isEqualTo(NotificationType.ADMISSION_NOT_YET);
            assertThat(n.getLink()).isEqualTo("/freelancer/selection/dossiers/3");
            assertThat(n.getTitle()).isEqualTo("Djerba");
        });
    }

    @Test
    void onlyServicesAndOnlyAdmissionTypes() throws Exception {
        mockMvc.perform(post("/api/notifications/internal").header(HttpHeaders.AUTHORIZATION, bearer(FREELANCER, "FREELANCER"))
                        .contentType(MediaType.APPLICATION_JSON).content(body("ADMISSION_ADMITTED")))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/notifications/internal").header(HttpHeaders.AUTHORIZATION, bearer(0, "SERVICE"))
                        .contentType(MediaType.APPLICATION_JSON).content(body("NEW_RATING")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("NOTIFICATION_TYPE_INVALID"));
    }
}
