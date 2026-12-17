package com.example.userservice.security;

import com.example.userservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Remembers when someone last used Khademni (the stories: « ils ont navigué aujourd'hui »).
 * Called on every signed-in request, it writes at most once per person every {@link #EVERY}:
 * the date is to the 5 minutes, never a trace of each page.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ActivityTracker {

    static final Duration EVERY = Duration.ofMinutes(5);

    private final UserRepository userRepository;
    private final Map<String, Instant> lastWrite = new ConcurrentHashMap<>();

    public void seen(String email) {
        if (email == null) {
            return;
        }
        String key = email.toLowerCase(Locale.ROOT);
        Instant now = Instant.now();
        Instant previous = lastWrite.get(key);
        if (previous != null && previous.plus(EVERY).isAfter(now)) {
            return;
        }
        lastWrite.put(key, now);
        try {
            userRepository.markActive(key, LocalDateTime.now());
        } catch (RuntimeException e) {
            // Never block a request for this: the next one tries again
            lastWrite.remove(key);
            log.warn("Could not record the activity of a user: {}", e.toString());
        }
    }

    /** For the tests: the next request writes again. */
    void forget() {
        lastWrite.clear();
    }
}
