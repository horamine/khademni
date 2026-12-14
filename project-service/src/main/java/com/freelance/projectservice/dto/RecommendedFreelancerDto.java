package com.freelance.projectservice.dto;

import com.freelance.projectservice.match.CompatibilityScore.Reason;

import java.util.List;

/** A freelancer recommended for a project, with their compatibility. */
public record RecommendedFreelancerDto(Long freelancerId, String name, List<String> skills, Integer dailyRate,
                                       int matchScore, List<Reason> reasons) {
}
