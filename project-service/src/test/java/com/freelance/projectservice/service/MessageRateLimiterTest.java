package com.freelance.projectservice.service;

import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

class MessageRateLimiterTest {

    /** A clock the test moves by hand. */
    static class MovingClock extends Clock {
        Instant now = Instant.parse("2026-12-10T10:00:00Z");

        void advance(Duration d) {
            now = now.plus(d);
        }

        @Override
        public ZoneId getZone() {
            return ZoneId.of("UTC");
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    private final MovingClock clock = new MovingClock();
    private final MessageRateLimiter limiter = new MessageRateLimiter(clock);

    @Test
    void twentyMessagesPerMinuteAreAllowedTheTwentyFirstIsRefused() {
        for (int i = 0; i < 20; i++) {
            limiter.acquire(7L);
            clock.advance(Duration.ofSeconds(1));
        }
        Throwable t = catchThrowable(() -> limiter.acquire(7L));
        assertThat(t).isInstanceOf(ApiException.class);
        assertThat(((ApiException) t).getCode()).isEqualTo(ErrorCode.MESSAGE_RATE_LIMITED);
        assertThat(((ApiException) t).getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
    }

    @Test
    void theLimitIsPerPerson() {
        for (int i = 0; i < 20; i++) {
            limiter.acquire(7L);
        }
        limiter.acquire(6L);
        assertThat(catchThrowable(() -> limiter.acquire(7L))).isInstanceOf(ApiException.class);
    }

    @Test
    void theWindowSlides() {
        for (int i = 0; i < 20; i++) {
            limiter.acquire(7L);
        }
        clock.advance(Duration.ofSeconds(59));
        assertThat(catchThrowable(() -> limiter.acquire(7L))).isInstanceOf(ApiException.class);
        clock.advance(Duration.ofSeconds(2));
        limiter.acquire(7L);
    }
}
