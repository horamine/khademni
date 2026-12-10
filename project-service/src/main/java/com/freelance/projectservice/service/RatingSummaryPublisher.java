package com.freelance.projectservice.service;

import com.freelance.projectservice.dto.FreelancerRatingSummary;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.Map;

/**
 * Sends the rating summary of a freelancer to user-service (PUT /api/freelancers/{id}/rating-summary,
 * role SERVICE). user-service keeps a copy so its freelancer list can filter and sort on the rating.
 */
@Slf4j
@Component
public class RatingSummaryPublisher {

    private final JwtService jwtService;
    private final WebClient userService;

    public RatingSummaryPublisher(JwtService jwtService, WebClient.Builder webClientBuilder,
                                  @Value("${user-service.url:http://user-service:8081}") String userServiceUrl) {
        this.jwtService = jwtService;
        this.userService = webClientBuilder.clone().baseUrl(userServiceUrl).build();
    }

    /** Throws when user-service does not answer (the caller decides whether to retry). */
    public void publish(FreelancerRatingSummary summary) {
        userService.put()
                .uri("/api/freelancers/{id}/rating-summary", summary.getFreelancerId())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtService.generateServiceToken())
                .bodyValue(Map.of("average", summary.getAverageScore(), "count", summary.getTotalRatings()))
                .retrieve()
                .toBodilessEntity()
                .block(Duration.ofSeconds(5));
    }

    /** Best effort after a new rating: the startup sync fixes any miss. */
    public void publishQuietly(FreelancerRatingSummary summary) {
        try {
            publish(summary);
        } catch (Exception e) {
            log.warn("Could not send the rating summary of freelancer {} to user-service: {}",
                    summary.getFreelancerId(), e.toString());
        }
    }
}
