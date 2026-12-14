package com.freelance.projectservice.service;

import com.freelance.projectservice.dto.MatchScoreDto;
import com.freelance.projectservice.dto.RecommendedFreelancerDto;
import com.freelance.projectservice.dto.RecommendedProjectDto;
import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.match.CompatibilityScore;
import com.freelance.projectservice.match.CompatibilityScore.FreelancerFacts;
import com.freelance.projectservice.match.CompatibilityScore.ProjectFacts;
import com.freelance.projectservice.match.CompatibilityScore.Result;
import com.freelance.projectservice.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Compatibility between projects and freelancers ({@link CompatibilityScore}), with the
 * freelancers read from user-service (public profile, with the métier of their membership).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MatchScoreService {

    private final WebClient.Builder webClientBuilder;
    private final ProjectRepository projectRepository;

    public MatchScoreDto computeScore(Long freelancerId, Long projectId, String authHeader) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ApiException(ErrorCode.PROJECT_NOT_FOUND));
        FreelancerFacts freelancer = fetchFreelancer(freelancerId, authHeader)
                .map(MatchScoreService::factsOf)
                .orElseThrow(() -> new ApiException(ErrorCode.FREELANCER_NOT_FOUND));
        Result r = CompatibilityScore.compute(factsOf(project), freelancer);
        return new MatchScoreDto(freelancerId, projectId, r.score(), r.reasons());
    }

    /** Open projects for a freelancer, best first. */
    public List<RecommendedProjectDto> recommendProjectsForFreelancer(Long freelancerId, int limit, String authHeader) {
        Optional<FreelancerFacts> facts = fetchFreelancer(freelancerId, authHeader).map(MatchScoreService::factsOf);
        if (facts.isEmpty()) {
            return List.of();
        }
        return projectRepository.findByStatus(ProjectStatus.OPEN).stream()
                .map(p -> {
                    Result r = CompatibilityScore.compute(factsOf(p), facts.get());
                    return new RecommendedProjectDto(p.getId(), p.getTitle(), p.getBudget(), p.getRequiredSkills(),
                            p.getTradeCode(), p.getDeadline(), r.score(), r.reasons());
                })
                .sorted(Comparator.comparingInt(RecommendedProjectDto::matchScore).reversed()
                        .thenComparing(RecommendedProjectDto::projectId, Comparator.reverseOrder()))
                .limit(Math.max(1, Math.min(limit, 50)))
                .toList();
    }

    /** Freelancers for a project, best first (the list carries no membership: the métier is not judged). */
    @SuppressWarnings("unchecked")
    public List<RecommendedFreelancerDto> recommendFreelancersForProject(Long projectId, int limit, String authHeader) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ApiException(ErrorCode.PROJECT_NOT_FOUND));
        ProjectFacts projectFacts = factsOf(project);
        List<Map<String, Object>> freelancers;
        try {
            freelancers = webClientBuilder.build().get().uri("/api/freelancers")
                    .header("Authorization", authHeader).retrieve().bodyToMono(List.class).block();
        } catch (Exception e) {
            log.warn("Could not read the freelancers: {}", e.toString());
            freelancers = List.of();
        }
        if (freelancers == null) {
            return List.of();
        }
        return freelancers.stream()
                .map(f -> {
                    FreelancerFacts facts = factsOf(f);
                    Result r = CompatibilityScore.compute(projectFacts, facts);
                    return new RecommendedFreelancerDto(asLong(f.get("id")), (String) f.get("name"), facts.skills(),
                            facts.dailyRate(), r.score(), r.reasons());
                })
                .sorted(Comparator.comparingInt(RecommendedFreelancerDto::matchScore).reversed())
                .limit(Math.max(1, Math.min(limit, 50)))
                .toList();
    }

    /**
     * Puts the compatibility on each application of the project (one read per freelancer).
     * A freelancer who cannot be read keeps no score.
     */
    public void attachScores(Project project, Collection<Application> applications, String authHeader) {
        ProjectFacts projectFacts = factsOf(project);
        Map<Long, Optional<FreelancerFacts>> cache = new HashMap<>();
        for (Application a : applications) {
            cache.computeIfAbsent(a.getFreelancerId(), id -> fetchFreelancer(id, authHeader).map(MatchScoreService::factsOf))
                    .ifPresent(facts -> {
                        Result r = CompatibilityScore.compute(projectFacts, facts);
                        a.setMatchScore(r.score());
                        a.setMatchReasons(r.reasons());
                    });
        }
    }

    static ProjectFacts factsOf(Project p) {
        return new ProjectFacts(p.getRequiredSkills(), p.getTradeCode(), p.getBudget());
    }

    @SuppressWarnings("unchecked")
    static FreelancerFacts factsOf(Map<String, Object> f) {
        List<String> skills = f.get("skills") instanceof List<?> l ? (List<String>) l : List.of();
        String trade = null;
        if (f.get("membership") instanceof Map<?, ?> m && m.get("trade") instanceof Map<?, ?> t && t.get("code") instanceof String c) {
            trade = c;
        }
        Integer rate = f.get("dailyRate") instanceof Number n ? n.intValue() : null;
        String availability = f.get("availabilityStatus") instanceof String s ? s : null;
        return new FreelancerFacts(skills, trade, rate, availability);
    }

    @SuppressWarnings("unchecked")
    private Optional<Map<String, Object>> fetchFreelancer(Long freelancerId, String authHeader) {
        try {
            WebClient.RequestHeadersSpec<?> request = webClientBuilder.build().get().uri("/api/freelancers/" + freelancerId);
            if (authHeader != null) {
                request = request.header("Authorization", authHeader);
            }
            return Optional.ofNullable(request.retrieve().bodyToMono(Map.class).block());
        } catch (Exception e) {
            log.warn("Could not read freelancer {}: {}", freelancerId, e.toString());
            return Optional.empty();
        }
    }

    private static Long asLong(Object o) {
        return o instanceof Number n ? n.longValue() : null;
    }
}
