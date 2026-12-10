package com.freelance.projectservice.security;

import com.freelance.projectservice.service.JwtService;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.stereotype.Component;

import java.security.Principal;

/**
 * Security of the WebSocket (STOMP) channel:
 * - CONNECT must carry "Authorization: Bearer <JWT>" (browsers cannot set headers on the
 *   WebSocket handshake, so the token travels in the STOMP CONNECT frame);
 * - a client may only subscribe to its own queue (/user/queue/...): Spring resolves it to
 *   the logged-in user, so nobody can listen to the conversations of someone else;
 * - clients send nothing over STOMP: messages are sent with the REST API (access checks,
 *   length and rate limits in one place).
 */
@Component
@RequiredArgsConstructor
public class StompAuthInterceptor implements ChannelInterceptor {

    public static final String USER_QUEUE_PREFIX = "/user/queue/";

    private final JwtService jwtService;

    /** The STOMP user: its name is the user id, used by convertAndSendToUser. */
    public record StompUser(String name, String role) implements Principal {
        @Override
        public String getName() {
            return name;
        }
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }
        StompCommand command = accessor.getCommand();
        switch (command) {
            case CONNECT, STOMP -> accessor.setUser(authenticate(accessor.getFirstNativeHeader("Authorization")));
            case SUBSCRIBE -> {
                requireUser(accessor);
                String destination = accessor.getDestination();
                if (destination == null || !destination.startsWith(USER_QUEUE_PREFIX)) {
                    throw new MessagingException("Abonnement refusé.");
                }
            }
            case SEND -> throw new MessagingException("Envoi par WebSocket non pris en charge : utilisez l'API.");
            default -> {
                // UNSUBSCRIBE, DISCONNECT, ACK...: nothing to check
            }
        }
        return message;
    }

    private StompUser authenticate(String header) {
        if (header == null || !header.startsWith("Bearer ")) {
            throw new MessagingException("Authentification requise.");
        }
        Claims claims;
        try {
            claims = jwtService.extractClaims(header.substring(7));
        } catch (Exception e) {
            throw new MessagingException("Jeton invalide.");
        }
        Long userId = claims.get("userId", Long.class);
        String role = claims.get("role", String.class);
        if (userId == null || userId <= 0 || role == null || "SERVICE".equals(role)) {
            throw new MessagingException("Jeton invalide.");
        }
        return new StompUser(String.valueOf(userId), role);
    }

    private static void requireUser(StompHeaderAccessor accessor) {
        if (!(accessor.getUser() instanceof StompUser)) {
            throw new MessagingException("Authentification requise.");
        }
    }
}
