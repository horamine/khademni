package com.freelance.projectservice.config;

import com.freelance.projectservice.service.NotificationService;
import com.freelance.projectservice.entity.NotificationType;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDateTime;
import java.util.Map;

import static com.freelance.projectservice.security.TestTokens.bearer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

/** Times are stored in UTC and leave the API with the offset of Tunis. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class TunisTimeTest {

    @Autowired
    JsonMapper jsonMapper;
    @Autowired
    MockMvc mockMvc;
    @Autowired
    NotificationService notificationService;

    @Test
    void aUtcTimeIsSentAtTheTimeOfTunis() {
        assertThat(TunisTime.format(LocalDateTime.of(2026, 12, 14, 20, 40))).isEqualTo("2026-12-14T21:40:00+01:00");
        // Late in the evening in UTC, it is already the next day in Tunis
        assertThat(TunisTime.format(LocalDateTime.of(2026, 12, 31, 23, 30))).isEqualTo("2027-01-01T00:30:00+01:00");
    }

    @Test
    void theApiMapperWritesEveryLocalDateTimeWithItsOffset() {
        String json = jsonMapper.writeValueAsString(Map.of("at", LocalDateTime.of(2026, 12, 14, 20, 40, 5)));
        assertThat(json).isEqualTo("{\"at\":\"2026-12-14T21:40:05+01:00\"}");
    }

    @Test
    void anApiAnswerCarriesTheOffset() throws Exception {
        long user = 9_100;
        notificationService.notify(user, NotificationType.NEW_RATING, "/freelancers/" + user, "Logo", "Dar Sfax");
        mockMvc.perform(get("/api/notifications").header(HttpHeaders.AUTHORIZATION, bearer(user, "FREELANCER")))
                .andExpect(jsonPath("$.items[0].createdAt", matchesPattern(".*T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?\\+01:00")));
    }
}
