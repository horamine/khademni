package com.example.userservice.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDateTime;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Times are stored in UTC and leave the API with the offset of Tunis. */
@SpringBootTest
@ActiveProfiles("test")
class TunisTimeTest {

    @Autowired
    JsonMapper jsonMapper;

    @Test
    void aUtcTimeIsSentAtTheTimeOfTunis() {
        assertThat(TunisTime.format(LocalDateTime.of(2026, 12, 14, 20, 40))).isEqualTo("2026-12-14T21:40:00+01:00");
        assertThat(TunisTime.format(LocalDateTime.of(2026, 12, 31, 23, 30))).isEqualTo("2027-01-01T00:30:00+01:00");
    }

    @Test
    void theApiMapperWritesEveryLocalDateTimeWithItsOffset() {
        String json = jsonMapper.writeValueAsString(Map.of("at", LocalDateTime.of(2026, 12, 14, 20, 40, 5)));
        assertThat(json).isEqualTo("{\"at\":\"2026-12-14T21:40:05+01:00\"}");
    }
}
