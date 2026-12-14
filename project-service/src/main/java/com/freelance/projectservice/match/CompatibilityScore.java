package com.freelance.projectservice.match;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * Compatibility between a project and a freelancer, from 0 to 100, with the reasons shown to
 * the company and to the freelancer ("4 compétences sur 5", "tarif dans le budget").
 *
 * <p>Four criteria, each worth some points:
 * <ul>
 *   <li>skills (40): share of the required skills the freelancer has;</li>
 *   <li>métier (25): the métier of the project is the one the freelancer was admitted in;</li>
 *   <li>rate (20): the budget covers at least {@value #COMFORTABLE_DAYS} days at the daily rate
 *       (half the points from 1 day, none below);</li>
 *   <li>availability (15): available now, soon (half), or not.</li>
 * </ul>
 * A criterion that cannot be judged (project without skills or métier, freelancer without rate
 * or availability) is left out, and the score is the share of the points that could be judged:
 * a missing rate neither helps nor hurts.
 */
public final class CompatibilityScore {

    public static final int SKILLS_POINTS = 40;
    public static final int TRADE_POINTS = 25;
    public static final int RATE_POINTS = 20;
    public static final int AVAILABILITY_POINTS = 15;
    /** A budget that pays this many days at the freelancer's rate is "dans le budget". */
    public static final int COMFORTABLE_DAYS = 3;

    private CompatibilityScore() {
    }

    /** What the score needs to know about the project. */
    public record ProjectFacts(List<String> requiredSkills, String tradeCode, Double budget) {
    }

    /** What the score needs to know about the freelancer (tradeCode: métier of admission). */
    public record FreelancerFacts(List<String> skills, String tradeCode, Integer dailyRate, String availabilityStatus) {
    }

    /**
     * One reason, translated by the frontend as MATCH.REASONS.&lt;code&gt; with its params
     * (e.g. SKILLS with matched=4, total=5). positive tells whether it speaks for the freelancer.
     */
    public record Reason(String code, Map<String, Object> params, boolean positive) {
    }

    public record Result(int score, List<Reason> reasons) {
    }

    public static Result compute(ProjectFacts project, FreelancerFacts freelancer) {
        double earned = 0;
        int possible = 0;
        List<Reason> reasons = new ArrayList<>();

        // Skills
        Set<String> required = normalized(project.requiredSkills());
        if (!required.isEmpty()) {
            Set<String> mine = normalized(freelancer.skills());
            long matched = required.stream().filter(mine::contains).count();
            earned += SKILLS_POINTS * (double) matched / required.size();
            possible += SKILLS_POINTS;
            reasons.add(new Reason("SKILLS", params("matched", matched, "total", required.size()),
                    matched * 2 >= required.size()));
        }

        // Métier
        if (notBlank(project.tradeCode()) && notBlank(freelancer.tradeCode())) {
            boolean same = project.tradeCode().equalsIgnoreCase(freelancer.tradeCode());
            earned += same ? TRADE_POINTS : 0;
            possible += TRADE_POINTS;
            reasons.add(new Reason(same ? "TRADE_MATCH" : "TRADE_OTHER", Map.of(), same));
        }

        // Rate against the budget
        if (freelancer.dailyRate() != null && freelancer.dailyRate() > 0 && project.budget() != null && project.budget() > 0) {
            double days = project.budget() / freelancer.dailyRate();
            Map<String, Object> amounts = params("rate", freelancer.dailyRate(), "budget", Math.round(project.budget()));
            possible += RATE_POINTS;
            if (days >= COMFORTABLE_DAYS) {
                earned += RATE_POINTS;
                reasons.add(new Reason("RATE_IN_BUDGET", amounts, true));
            } else if (days >= 1) {
                earned += RATE_POINTS / 2.0;
                reasons.add(new Reason("RATE_TIGHT", amounts, false));
            } else {
                reasons.add(new Reason("RATE_OVER", amounts, false));
            }
        }

        // Availability
        if (notBlank(freelancer.availabilityStatus())) {
            possible += AVAILABILITY_POINTS;
            switch (freelancer.availabilityStatus()) {
                case "AVAILABLE" -> {
                    earned += AVAILABILITY_POINTS;
                    reasons.add(new Reason("AVAILABLE", Map.of(), true));
                }
                case "SOON" -> {
                    earned += AVAILABILITY_POINTS / 2.0;
                    reasons.add(new Reason("AVAILABLE_SOON", Map.of(), true));
                }
                default -> reasons.add(new Reason("UNAVAILABLE", Map.of(), false));
            }
        }

        int score = possible == 0 ? 0 : (int) Math.round(100 * earned / possible);
        return new Result(score, List.copyOf(reasons));
    }

    private static Set<String> normalized(List<String> values) {
        Set<String> set = new LinkedHashSet<>();
        if (values != null) {
            values.stream().filter(Objects::nonNull).map(s -> s.trim().toLowerCase(Locale.ROOT))
                    .filter(s -> !s.isEmpty()).forEach(set::add);
        }
        return set;
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    private static Map<String, Object> params(String k1, Object v1, String k2, Object v2) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put(k1, v1);
        map.put(k2, v2);
        return map;
    }
}
