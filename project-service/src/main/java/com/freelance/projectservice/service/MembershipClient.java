package com.freelance.projectservice.service;

import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.time.Duration;

/**
 * Asks user-service whether a freelancer is a member of Khademni (admitted by the selection,
 * or founder): GET /api/selection/members/{id} answers 200 for a member, 404 otherwise.
 * Missions are reserved to members, so when user-service does not answer the application
 * is refused (MEMBERSHIP_CHECK_UNAVAILABLE) rather than let through.
 */
@Slf4j
@Component
public class MembershipClient {

    private static final Duration TIMEOUT = Duration.ofSeconds(3);

    private final JwtService jwtService;
    private final WebClient userService;

    public MembershipClient(JwtService jwtService, WebClient.Builder webClientBuilder,
                            @Value("${user-service.url:http://user-service:8081}") String userServiceUrl) {
        this.jwtService = jwtService;
        this.userService = webClientBuilder.clone().baseUrl(userServiceUrl).build();
    }

    public boolean isMember(Long freelancerId) {
        try {
            userService.get()
                    .uri("/api/selection/members/{id}", freelancerId)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtService.generateServiceToken())
                    .retrieve()
                    .toBodilessEntity()
                    .block(TIMEOUT);
            return true;
        } catch (WebClientResponseException.NotFound e) {
            return false;
        } catch (Exception e) {
            log.warn("Could not check the membership of freelancer {}: {}", freelancerId, e.toString());
            throw new ApiException(ErrorCode.MEMBERSHIP_CHECK_UNAVAILABLE);
        }
    }
}
