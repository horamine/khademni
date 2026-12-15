package com.example.userservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RealisationRequest {

    @NotBlank(message = "Le titre est obligatoire.")
    @Size(max = 100, message = "Le titre ne doit pas dépasser 100 caractères.")
    private String title;

    @Size(max = 500, message = "L'objectif ne doit pas dépasser 500 caractères.")
    private String objective;

    /** What the freelancer did. */
    @Size(max = 1000, message = "La description ne doit pas dépasser 1000 caractères.")
    private String description;

    @Size(max = 500, message = "Le résultat ne doit pas dépasser 500 caractères.")
    private String result;

    @Pattern(regexp = FreelancerProfileRequest.URL_PATTERN, message = "Le lien doit commencer par http:// ou https://.")
    private String link;
}
