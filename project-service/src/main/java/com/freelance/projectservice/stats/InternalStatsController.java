package com.freelance.projectservice.stats;

import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;

/**
 * Figures of project-service for the admin dashboard of user-service (role SERVICE only).
 * Not routed by the gateway: only the services call it, inside the Docker network.
 */
@RestController
@RequestMapping("/api/internal/stats")
@RequiredArgsConstructor
public class InternalStatsController {

    private final PlatformStatsService statsService;

    /** since: start of the period, UTC (projects per métier count from there). */
    @GetMapping
    @PreAuthorize("hasRole('SERVICE')")
    public PlatformStats stats(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime since) {
        return statsService.stats(since);
    }
}
