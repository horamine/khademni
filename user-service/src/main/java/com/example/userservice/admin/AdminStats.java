package com.example.userservice.admin;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * The live admin dashboard (GET /api/admin/stats). Figures of project-service are null when it
 * does not answer (projectsAvailable false): the page shows the rest.
 */
public record AdminStats(
        String periode,
        LocalDateTime generatedAt,
        boolean projectsAvailable,
        Tiles tiles,
        List<SignupDay> signups,
        Funnel funnel,
        List<TradeProjects> projectsByTrade,
        List<Event> events,
        Alerts alerts) {

    /**
     * @param connectedNow        people with the app open right now (live WebSocket session)
     * @param freelancersToday    freelances signed up today (day of Tunis)
     * @param companiesToday      companies signed up today
     * @param dossiersToExamine   dossiers deposited or in examination, waiting for a decision
     * @param dossiersOver48h     among them, deposited more than 48 h ago
     * @param protectedAmount     dinars set aside on the contracts in progress (null: project-service silent)
     */
    public record Tiles(Long connectedNow, long freelancersToday, long companiesToday, long admittedMembers,
                        long dossiersToExamine, long dossiersOver48h, Long openProjects, Long contractsInProgress,
                        Long protectedAmount) {
    }

    /** Signups of one day of the period: the two series of the curve. */
    public record SignupDay(LocalDate date, long freelancers, long companies) {
    }

    /** Freelances signed up during the period, and how far each got. */
    public record Funnel(long signedUp, long dossierStarted, long deposited, long admitted) {
    }

    /** Projects published during the period in one métier (code null: no métier). */
    public record TradeProjects(String code, String nameFr, String nameAr, long count) {
    }

    /**
     * @param type SIGNUP_FREELANCER, SIGNUP_COMPANY, DOSSIER_DEPOSITED, MEMBER_ADMITTED, POST_REPORTED,
     *             PROJECT_PUBLISHED, CONTRACT_PROPOSED
     * @param name who did it
     * @param detail title of the project or métier in French (may be null)
     * @param detailAr the métier in Arabic (null: detail is the same in both languages)
     * @param link page of the app to open, when there is one
     */
    public record Event(String type, LocalDateTime at, String name, String detail, String detailAr, String link) {
    }

    public record Alerts(List<LateDossier> lateDossiers, List<LateExamination> lateExaminations,
                         List<ReportedPost> reportedPosts) {
    }

    public record LateDossier(Long dossierId, String candidate, String status, LocalDateTime submittedAt) {
    }

    public record LateExamination(Long dossierId, String examiner, String candidate, LocalDateTime assignedAt) {
    }

    public record ReportedPost(Long postId, String author, String excerpt, long reports, LocalDateTime lastReportAt) {
    }
}
