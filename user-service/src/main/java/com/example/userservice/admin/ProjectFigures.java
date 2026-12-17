package com.example.userservice.admin;

import java.time.OffsetDateTime;
import java.util.List;

/** What project-service answers on GET /api/internal/stats (see PlatformStats there). */
public record ProjectFigures(long connectedNow, long openProjects, long contractsInProgress, long protectedAmount,
                             List<TradeCount> projectsByTrade, List<Event> events) {

    public record TradeCount(String tradeCode, long count) {
    }

    public record Event(String type, OffsetDateTime at, Long actorId, Long projectId, String title) {
    }
}
