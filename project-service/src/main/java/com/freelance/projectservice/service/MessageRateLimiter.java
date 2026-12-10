package com.freelance.projectservice.service;

import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * At most 20 messages per minute and per person (sliding window), to stop floods.
 * Kept in memory: enough for one project-service instance.
 */
@Component
public class MessageRateLimiter {

    public static final int LIMIT = 20;
    public static final Duration WINDOW = Duration.ofMinutes(1);

    private final Clock clock;
    private final Map<Long, Deque<Instant>> sentByUser = new ConcurrentHashMap<>();

    @Autowired
    public MessageRateLimiter() {
        this(Clock.systemUTC());
    }

    MessageRateLimiter(Clock clock) {
        this.clock = clock;
    }

    /** Counts one message for the user, or refuses it (429) when the limit is reached. */
    public void acquire(Long userId) {
        Instant now = clock.instant();
        Instant windowStart = now.minus(WINDOW);
        Deque<Instant> sent = sentByUser.computeIfAbsent(userId, id -> new ArrayDeque<>());
        synchronized (sent) {
            while (!sent.isEmpty() && !sent.peekFirst().isAfter(windowStart)) {
                sent.pollFirst();
            }
            if (sent.size() >= LIMIT) {
                throw new ApiException(ErrorCode.MESSAGE_RATE_LIMITED);
            }
            sent.addLast(now);
        }
    }
}
