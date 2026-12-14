package com.freelance.projectservice.match;

import com.freelance.projectservice.match.CompatibilityScore.FreelancerFacts;
import com.freelance.projectservice.match.CompatibilityScore.ProjectFacts;
import com.freelance.projectservice.match.CompatibilityScore.Reason;
import com.freelance.projectservice.match.CompatibilityScore.Result;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class CompatibilityScoreTest {

    private static final ProjectFacts SITE = new ProjectFacts(
            List.of("Angular", "TypeScript", "SCSS", "Docker", "Figma"), "FRONTEND_DEV", 1500.0);

    private static List<String> codes(Result r) {
        return r.reasons().stream().map(Reason::code).toList();
    }

    @Test
    void aPerfectFitScores100() {
        Result r = CompatibilityScore.compute(SITE, new FreelancerFacts(
                List.of("angular", " TypeScript ", "scss", "docker", "FIGMA", "Java"), "FRONTEND_DEV", 300, "AVAILABLE"));
        assertThat(r.score()).isEqualTo(100);
        assertThat(codes(r)).containsExactly("SKILLS", "TRADE_MATCH", "RATE_IN_BUDGET", "AVAILABLE");
        assertThat(r.reasons().get(0).params()).containsEntry("matched", 5L).containsEntry("total", 5);
    }

    @Test
    void fourSkillsOutOfFiveCountForFourFifthsOfTheSkillPoints() {
        Result r = CompatibilityScore.compute(SITE, new FreelancerFacts(
                List.of("Angular", "TypeScript", "SCSS", "Docker"), "FRONTEND_DEV", 300, "AVAILABLE"));
        // 32/40 + 25 + 20 + 15 = 92
        assertThat(r.score()).isEqualTo(92);
        assertThat(r.reasons().get(0)).isEqualTo(new Reason("SKILLS", Map.of("matched", 4L, "total", 5), true));
    }

    @Test
    void anotherMetierGivesNoMetierPoints() {
        Result r = CompatibilityScore.compute(SITE, new FreelancerFacts(
                List.of("Angular", "TypeScript", "SCSS", "Docker", "Figma"), "UI_DESIGNER", 300, "AVAILABLE"));
        assertThat(r.score()).isEqualTo(75);
        assertThat(codes(r)).contains("TRADE_OTHER");
    }

    @Test
    void theRateIsJudgedAgainstTheBudget() {
        List<String> skills = List.of("Angular", "TypeScript", "SCSS", "Docker", "Figma");
        // 1500 DT: 5 days at 300, 2 days at 700, less than a day at 2000
        assertThat(codes(CompatibilityScore.compute(SITE, new FreelancerFacts(skills, "FRONTEND_DEV", 500, "AVAILABLE"))))
                .contains("RATE_IN_BUDGET");
        Result tight = CompatibilityScore.compute(SITE, new FreelancerFacts(skills, "FRONTEND_DEV", 700, "AVAILABLE"));
        assertThat(codes(tight)).contains("RATE_TIGHT");
        assertThat(tight.score()).isEqualTo(90);
        Result over = CompatibilityScore.compute(SITE, new FreelancerFacts(skills, "FRONTEND_DEV", 2000, "AVAILABLE"));
        assertThat(codes(over)).contains("RATE_OVER");
        assertThat(over.score()).isEqualTo(80);
        assertThat(over.reasons().get(2).params()).containsEntry("rate", 2000).containsEntry("budget", 1500L);
    }

    @Test
    void availabilitySoonCountsHalf() {
        List<String> skills = List.of("Angular", "TypeScript", "SCSS", "Docker", "Figma");
        assertThat(CompatibilityScore.compute(SITE, new FreelancerFacts(skills, "FRONTEND_DEV", 300, "SOON")).score()).isEqualTo(93);
        Result busy = CompatibilityScore.compute(SITE, new FreelancerFacts(skills, "FRONTEND_DEV", 300, "UNAVAILABLE"));
        assertThat(busy.score()).isEqualTo(85);
        assertThat(busy.reasons().get(3).positive()).isFalse();
    }

    @Test
    void whatCannotBeJudgedIsLeftOut() {
        // No rate, no availability, project without métier: only the skills count
        Result r = CompatibilityScore.compute(new ProjectFacts(List.of("Angular", "Docker"), null, 1500.0),
                new FreelancerFacts(List.of("Angular"), "FRONTEND_DEV", null, null));
        assertThat(r.score()).isEqualTo(50);
        assertThat(codes(r)).containsExactly("SKILLS");
    }

    @Test
    void nothingToJudgeScoresZeroWithoutReasons() {
        Result r = CompatibilityScore.compute(new ProjectFacts(List.of(), null, null),
                new FreelancerFacts(List.of(), null, null, null));
        assertThat(r.score()).isZero();
        assertThat(r.reasons()).isEmpty();
    }

    @Test
    void theScoreStaysBetween0And100() {
        Result none = CompatibilityScore.compute(SITE, new FreelancerFacts(List.of("Cobol"), "WEB_WRITER", 5000, "UNAVAILABLE"));
        assertThat(none.score()).isZero();
        assertThat(none.reasons()).allMatch(reason -> !reason.positive());
    }
}
