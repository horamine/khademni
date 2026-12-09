package com.freelance.projectservice.migration;

import com.freelance.projectservice.service.JwtService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import javax.sql.DataSource;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Data part of the "projects.client_id: email -> numeric user id" migration
 * (see {@link ProjectClientIdSchemaMigration}).
 *
 * The user ids live in user-service, so the emails kept in legacy_client_email are
 * sent to POST /api/users/ids-by-email with a service token. Runs in the background:
 * user-service may still be starting, so it retries every 20 s (up to 30 times).
 * A project whose email matches no account keeps client_id = null (admin only) and is logged.
 */
@Slf4j
@Component
public class ProjectClientIdDataMigration implements ApplicationRunner {

    private static final int MAX_ATTEMPTS = 30;
    private static final long RETRY_SECONDS = 20;

    private final JdbcTemplate jdbc;
    private final JwtService jwtService;
    private final WebClient userService;

    private int attempts;
    private ScheduledExecutorService executor;

    public ProjectClientIdDataMigration(DataSource dataSource, JwtService jwtService,
                                        WebClient.Builder webClientBuilder,
                                        @Value("${user-service.url:http://user-service:8081}") String userServiceUrl) {
        this.jdbc = new JdbcTemplate(dataSource);
        this.jwtService = jwtService;
        this.userService = webClientBuilder.clone().baseUrl(userServiceUrl).build();
    }

    @Override
    public void run(ApplicationArguments args) {
        if (pendingEmails().isEmpty()) {
            return;
        }
        executor = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread thread = new Thread(r, "project-client-id-migration");
            thread.setDaemon(true);
            return thread;
        });
        executor.schedule(this::attempt, 0, TimeUnit.SECONDS);
    }

    private void attempt() {
        attempts++;
        try {
            migrate();
            executor.shutdown();
        } catch (Exception e) {
            if (attempts >= MAX_ATTEMPTS) {
                log.error("Projects client id migration gave up after {} attempts: {}", attempts, e.toString());
                executor.shutdown();
            } else {
                log.info("Projects client id migration: user-service not ready ({}), retry in {} s",
                        e.toString(), RETRY_SECONDS);
                executor.schedule(this::attempt, RETRY_SECONDS, TimeUnit.SECONDS);
            }
        }
    }

    /** One pass of the migration; package-private for the tests. */
    void migrate() {
        List<String> emails = pendingEmails();
        if (emails.isEmpty()) {
            return;
        }
        Map<String, Long> ids = userService.post()
                .uri("/api/users/ids-by-email")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtService.generateServiceToken())
                .bodyValue(emails)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Long>>() { })
                .block(Duration.ofSeconds(10));

        int updated = 0;
        for (String email : emails) {
            Long id = ids == null ? null : ids.get(email.trim().toLowerCase());
            if (id == null) {
                log.warn("Projects client id migration: no account for {}, its projects keep client_id = null", email);
                continue;
            }
            updated += jdbc.update(
                    "UPDATE projects SET client_id = ? WHERE client_id IS NULL AND legacy_client_email = ?", id, email);
        }
        log.info("Projects client id migration: {} project(s) linked to their client id", updated);
    }

    /** Emails of projects not migrated yet; empty when there is no legacy column. */
    private List<String> pendingEmails() {
        Integer legacyColumns = jdbc.queryForObject(
                "SELECT count(*) FROM information_schema.columns WHERE table_schema = current_schema() "
                        + "AND table_name = 'projects' AND column_name = 'legacy_client_email'",
                Integer.class);
        if (legacyColumns == null || legacyColumns == 0) {
            return List.of();
        }
        return jdbc.queryForList(
                "SELECT DISTINCT legacy_client_email FROM projects "
                        + "WHERE client_id IS NULL AND legacy_client_email IS NOT NULL",
                String.class);
    }
}
