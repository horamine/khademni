package com.freelance.projectservice.service;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

/**
 * Reads user names from user-service (GET /api/users/names?ids=...).
 *
 * Contracts and applications only store user ids; the names live in user-service.
 * The call reuses the JWT of the current request. If user-service does not answer,
 * an empty map is returned: lists still load, only without names.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UserNameClient {

    private static final Duration TIMEOUT = Duration.ofSeconds(3);

    private final WebClient.Builder webClientBuilder;

    public Map<Long, String> namesOf(Collection<Long> ids) {
        return fetch("/api/users/names", ids);
    }

    /** Company names of clients (their own name when they gave no company), for the reviews. */
    public Map<Long, String> companiesOf(Collection<Long> ids) {
        return fetch("/api/users/companies", ids);
    }

    private Map<Long, String> fetch(String path, Collection<Long> ids) {
        String joinedIds = ids.stream()
                .filter(Objects::nonNull)
                .distinct()
                .map(String::valueOf)
                .collect(Collectors.joining(","));
        String authHeader = currentAuthorizationHeader();
        if (joinedIds.isEmpty() || authHeader == null) {
            return Map.of();
        }
        try {
            Map<String, String> body = webClientBuilder.build()
                    .get()
                    .uri(uri -> uri.path(path).queryParam("ids", joinedIds).build())
                    .header(HttpHeaders.AUTHORIZATION, authHeader)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, String>>() { })
                    .block(TIMEOUT);
            Map<Long, String> names = new HashMap<>();
            if (body != null) {
                body.forEach((id, name) -> names.put(Long.valueOf(id), name));
            }
            return names;
        } catch (Exception e) {
            log.warn("Could not load user names from user-service: {}", e.toString());
            return Map.of();
        }
    }

    private static String currentAuthorizationHeader() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            HttpServletRequest request = attributes.getRequest();
            return request.getHeader(HttpHeaders.AUTHORIZATION);
        }
        return null;
    }
}
