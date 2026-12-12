package com.example.userservice.selection.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Opinion of one examiner on one criterion, with a comment for the freelancer. */
@Embeddable
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CriterionOpinion {

    @Column(nullable = false)
    private Long criterionId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private Verdict verdict;

    @Column(length = 1000)
    private String comment;
}
