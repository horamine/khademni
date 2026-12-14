package com.freelance.projectservice.config;

import org.springframework.boot.jackson.JacksonComponent;
import tools.jackson.core.JsonGenerator;
import tools.jackson.databind.SerializationContext;
import tools.jackson.databind.ser.std.StdSerializer;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.TimeZone;

/**
 * Dates and times of Khademni.
 * <ul>
 *   <li>Stored in UTC: the JVM runs in UTC ({@link #useUtc()}, called first thing in main),
 *       so every {@code LocalDateTime.now()} is a UTC time.</li>
 *   <li>Sent with their offset, at the time of Tunis: {@code 2026-12-14T21:40:00+01:00}, so the
 *       frontend never has to guess the zone of a date.</li>
 *   <li>"Today" is the day in Tunis ({@link #today()}).</li>
 * </ul>
 */
public final class TunisTime {

    public static final ZoneId TUNIS = ZoneId.of("Africa/Tunis");

    private TunisTime() {
    }

    public static void useUtc() {
        TimeZone.setDefault(TimeZone.getTimeZone(ZoneOffset.UTC));
    }

    public static Clock clock() {
        return Clock.system(TUNIS);
    }

    public static LocalDate today() {
        return LocalDate.now(TUNIS);
    }

    /** A stored UTC time, as sent to the frontend: ISO 8601 with the offset of Tunis. */
    public static String format(LocalDateTime utc) {
        return utc.atOffset(ZoneOffset.UTC).atZoneSameInstant(TUNIS).toOffsetDateTime()
                .format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
    }

    /** Every LocalDateTime of the API goes out with its offset (registered by Spring Boot). */
    @JacksonComponent
    public static class Serializer extends StdSerializer<LocalDateTime> {

        public Serializer() {
            super(LocalDateTime.class);
        }

        @Override
        public void serialize(LocalDateTime value, JsonGenerator gen, SerializationContext ctxt) {
            gen.writeString(format(value));
        }
    }
}
