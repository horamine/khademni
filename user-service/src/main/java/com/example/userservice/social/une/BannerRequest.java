package com.example.userservice.social.une;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * A banner as the admin writes it. The link is a path of Khademni: it starts with one « / »
 * and holds no space, quote or angle bracket.
 */
public record BannerRequest(
        @NotNull Banner.Tone tone,
        @NotBlank @Size(max = 60) String kickerFr,
        @Size(max = 60) String kickerAr,
        @NotBlank @Size(max = 80) String titleFr,
        @Size(max = 80) String titleAr,
        @NotBlank @Size(max = 240) String textFr,
        @Size(max = 240) String textAr,
        @NotBlank @Size(max = 30) String ctaFr,
        @Size(max = 30) String ctaAr,
        @NotBlank @Size(max = 200) @Pattern(regexp = "^/(?![/\\\\])[A-Za-z0-9/_\\-?=&%.#]*$") String link,
        @Min(0) @Max(99) int position,
        boolean active) {
}
