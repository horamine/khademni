package com.example.userservice.selection.service;

import com.example.userservice.service.JwtService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.HashMap;
import java.util.Map;

/**
 * Creates a notification in project-service, which stores and pushes all notifications
 * (POST /api/notifications/internal, role SERVICE). Best effort: a notification that cannot
 * be sent is logged and never makes the selection action fail.
 */
@Slf4j
@Component
public class NotificationSender {

    private final JwtService jwtService;
    private final RestClient projectService;

    public NotificationSender(JwtService jwtService,
                              @Value("${project-service.url:http://project-service:8082}") String projectServiceUrl) {
        this.jwtService = jwtService;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(2000);
        factory.setReadTimeout(3000);
        this.projectService = RestClient.builder().baseUrl(projectServiceUrl).requestFactory(factory).build();
    }

    public void send(Long userId, String type, String link, String title) {
        try {
            Map<String, Object> body = new HashMap<>();
            body.put("userId", userId);
            body.put("type", type);
            body.put("link", link);
            body.put("title", title);
            projectService.post()
                    .uri("/api/notifications/internal")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtService.generateServiceToken())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.warn("Could not send notification {} to user {}: {}", type, userId, e.toString());
        }
    }
}
