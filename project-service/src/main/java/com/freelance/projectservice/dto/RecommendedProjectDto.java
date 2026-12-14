package com.freelance.projectservice.dto;

import com.freelance.projectservice.match.CompatibilityScore.Reason;

import java.time.LocalDate;
import java.util.List;

/** An open project recommended to a freelancer, with its compatibility. */
public record RecommendedProjectDto(Long projectId, String title, Double budget, List<String> requiredSkills,
                                    String tradeCode, LocalDate deadline, int matchScore, List<Reason> reasons) {
}
