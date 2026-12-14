package com.freelance.projectservice.dto;

import com.freelance.projectservice.match.CompatibilityScore.Reason;

import java.util.List;

/** Compatibility of a freelancer with a project: 0 to 100, with the reasons. */
public record MatchScoreDto(Long freelancerId, Long projectId, int score, List<Reason> reasons) {
}
