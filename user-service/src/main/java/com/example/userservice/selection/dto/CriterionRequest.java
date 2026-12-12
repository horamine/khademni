package com.example.userservice.selection.dto;

import com.example.userservice.selection.entity.ProofType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Creation or change of a criterion by the admin; without position it goes last. */
public record CriterionRequest(
        @NotBlank @Size(max = 200) String titleFr,
        @NotBlank @Size(max = 200) String titleAr,
        @Size(max = 1000) String descriptionFr,
        @Size(max = 1000) String descriptionAr,
        @NotNull ProofType proofType,
        @Min(1) Integer position) {
}
