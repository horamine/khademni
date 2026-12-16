package com.freelance.projectservice.stats;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Figures of project-service for the live admin dashboard, read by user-service
 * (GET /api/internal/stats, role SERVICE): user-service holds the people, project-service the work.
 *
 * @param connectedNow        people with a live WebSocket session (every signed-in tab opens one)
 * @param openProjects        projects open to applications
 * @param contractsInProgress contracts being carried out (ACTIVE)
 * @param protectedAmount     dinars set aside on those contracts, paid at delivery
 * @param projectsByTrade     projects published since the start of the period, per métier code
 *                            (null code: no métier)
 * @param events              latest projects published and contracts proposed, newest first
 */
public record PlatformStats(long connectedNow, long openProjects, long contractsInProgress, long protectedAmount,
                            List<TradeCount> projectsByTrade, List<Event> events) {

    public record TradeCount(String tradeCode, long count) {
    }

    /**
     * @param type     PROJECT_PUBLISHED or CONTRACT_PROPOSED
     * @param at       when it happened (UTC, sent with the offset of Tunis)
     * @param actorId  the company (client id) behind it
     * @param title    title of the project
     */
    public record Event(String type, LocalDateTime at, Long actorId, Long projectId, String title) {
    }
}
