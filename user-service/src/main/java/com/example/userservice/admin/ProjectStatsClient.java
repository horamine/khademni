package com.example.userservice.admin;

import com.example.userservice.service.JwtService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.LocalDateTime;
import java.util.Optional;

/**
 * Reads the figures of project-service (projects, contracts, live connections) with a service
 * token: project-service keeps its own database, nothing is copied here. Best effort: when
 * project-service does not answer, the dashboard shows the rest and says so.
 */
@Slf4j
@Component
public class ProjectStatsClient {

    private final JwtService jwtService;
    private final RestClient projectService;

    public ProjectStatsClient(JwtService jwtService,
                              @Value("${project-service.url:http://project-service:8082}") String projectServiceUrl) {
        this.jwtService = jwtService;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(2000);
        factory.setReadTimeout(3000);
        this.projectService = RestClient.builder().baseUrl(projectServiceUrl).requestFactory(factory).build();
    }

    /** since: start of the period, UTC. */
    public Optional<ProjectFigures> figures(LocalDateTime since) {
        try {
            return Optional.ofNullable(projectService.get()
                    .uri(b -> b.path("/api/internal/stats").queryParam("since", since.withNano(0).toString()).build())
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtService.generateServiceToken())
                    .retrieve()
                    .body(ProjectFigures.class));
        } catch (Exception e) {
            log.warn("Could not read the figures of project-service: {}", e.toString());
            return Optional.empty();
        }
    }
}
