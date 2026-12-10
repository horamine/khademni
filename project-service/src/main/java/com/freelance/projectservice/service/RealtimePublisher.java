package com.freelance.projectservice.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Pushes events to a user over WebSocket (STOMP destination /user/queue/events).
 * Each event is { type, payload }: MESSAGE, READ or NOTIFICATION.
 * A failed push is only logged: the client reloads what it missed when it reconnects.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class RealtimePublisher {

    public static final String DESTINATION = "/queue/events";

    private final SimpMessagingTemplate messagingTemplate;

    public void toUser(Long userId, String type, Object payload) {
        if (userId == null) {
            return;
        }
        try {
            messagingTemplate.convertAndSendToUser(String.valueOf(userId), DESTINATION,
                    Map.of("type", type, "payload", payload));
        } catch (Exception e) {
            log.warn("Could not push {} to user {}: {}", type, userId, e.toString());
        }
    }
}
