package com.example.userservice.selection.dto;

import com.example.userservice.selection.entity.CriterionOpinion;
import com.example.userservice.selection.entity.Decision;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;
import java.util.List;

/** One examiner's review, for the admin (all reviews) or the examiner (their own). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ReviewView(DossierView.Person examiner, LocalDateTime assignedAt, LocalDateTime submittedAt,
                         Decision recommendation, String comment, List<CriterionOpinion> opinions) {
}
