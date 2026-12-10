package com.example.userservice.dto;

import com.example.userservice.entity.AvailabilityStatus;
import com.example.userservice.entity.Governorate;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

/**
 * What a freelancer can change on their profile (PUT /api/freelancers/{id}).
 * Email, role, files and ratings are not part of it.
 */
@Data
public class FreelancerProfileRequest {

    /** Links must be web addresses: no "javascript:" or other scheme ends up in an href. */
    public static final String URL_PATTERN = "^(https?://[^\\s<>\"]{1,290})?$";

    @NotBlank(message = "Le nom est obligatoire.")
    @Size(min = 2, max = 100, message = "Le nom doit contenir entre 2 et 100 caractères.")
    private String name;

    @Size(max = 1000, message = "La bio ne doit pas dépasser 1000 caractères.")
    private String bio;

    private Governorate city;

    @Size(max = 100, message = "Le métier ne doit pas dépasser 100 caractères.")
    private String jobTitle;

    @Size(max = 30, message = "30 compétences au maximum.")
    private List<@Size(max = 50, message = "Une compétence ne doit pas dépasser 50 caractères.") String> skills;

    @Min(value = 0, message = "Le tarif journalier doit être positif.")
    @Max(value = 100000, message = "Le tarif journalier ne doit pas dépasser 100 000 DT.")
    private Integer dailyRate;

    private AvailabilityStatus availabilityStatus;

    @Min(value = 0, message = "L'expérience doit être positive.")
    @Max(value = 60, message = "L'expérience ne doit pas dépasser 60 ans.")
    private Integer experienceYears;

    @Min(value = 0, message = "La disponibilité doit être positive.")
    @Max(value = 80, message = "La disponibilité ne doit pas dépasser 80 heures par semaine.")
    private Integer availability;

    @Pattern(regexp = URL_PATTERN, message = "Le lien GitHub doit commencer par http:// ou https://.")
    private String githubUrl;
    @Pattern(regexp = URL_PATTERN, message = "Le lien Behance doit commencer par http:// ou https://.")
    private String behanceUrl;
    @Pattern(regexp = URL_PATTERN, message = "Le lien LinkedIn doit commencer par http:// ou https://.")
    private String linkedinUrl;
    @Pattern(regexp = URL_PATTERN, message = "Le site doit commencer par http:// ou https://.")
    private String websiteUrl;
}
