package com.freelance.projectservice.service;

import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.match.CompatibilityScore.FreelancerFacts;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class MatchScoreServiceTest {

    @Test
    void theProfileOfUserServiceGivesTheFactsOfTheScore() {
        Map<String, Object> profile = Map.of(
                "id", 31, "skills", List.of("Angular", "SCSS"), "dailyRate", 300, "availabilityStatus", "SOON",
                "membership", Map.of("memberNumber", "KH-2026-0036", "trade", Map.of("id", 1, "code", "FRONTEND_DEV")));
        assertThat(MatchScoreService.factsOf(profile))
                .isEqualTo(new FreelancerFacts(List.of("Angular", "SCSS"), "FRONTEND_DEV", 300, "SOON"));
    }

    @Test
    void aFreelancerWhoIsNotAMemberHasNoMetier() {
        FreelancerFacts facts = MatchScoreService.factsOf(Map.of("id", 32, "skills", List.of()));
        assertThat(facts.tradeCode()).isNull();
        assertThat(facts.dailyRate()).isNull();
        assertThat(facts.availabilityStatus()).isNull();
    }

    @Test
    void theMetierOfAProjectIsATradeCode() {
        Validator validator = Validation.buildDefaultValidatorFactory().getValidator();
        Project project = new Project();
        project.setTitle("Site vitrine");
        project.setDescription("Un site vitrine pour une maison d'hôtes à Djerba.");
        project.setBudget(1500.0);
        project.setTradeCode("FRONTEND_DEV");
        assertThat(validator.validate(project)).isEmpty();
        project.setTradeCode(null);
        assertThat(validator.validate(project)).isEmpty();
        project.setTradeCode("frontend dev");
        assertThat(validator.validate(project)).extracting(v -> v.getPropertyPath().toString()).containsExactly("tradeCode");
    }
}
