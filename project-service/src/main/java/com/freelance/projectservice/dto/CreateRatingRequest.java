package com.freelance.projectservice.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateRatingRequest {
    @NotNull(message = "Le contrat est obligatoire.")
    private Long contractId;
    @NotNull(message = "La note est obligatoire.")
    @Min(value = 1, message = "La note doit être entre 1 et 5.")
    @Max(value = 5, message = "La note doit être entre 1 et 5.")
    private Integer score;
    @Size(max = 1000, message = "Le commentaire ne doit pas dépasser 1000 caractères.")
    private String comment;
}
