package com.example.userservice.escale.dto;

import com.example.userservice.escale.entity.PortNewsKind;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * A piece of news from the port. Titles are required, except for ARRIVEES (its title is
 * « Arrivés au port » and the promotion), which needs the promotion.
 */
public record NewsRequest(
        @NotNull PortNewsKind kind,
        @Size(max = 140) String titleFr,
        @Size(max = 140) String titleAr,
        @Size(max = 700) String textFr,
        @Size(max = 700) String textAr,
        @Size(max = 300)
        @Pattern(regexp = "^$|^/(?!/)[A-Za-z0-9/_\\-?=&#.%]*$|^https?://[^\\s<>\"]+$",
                message = "Une page du site (/standard) ou une adresse http(s).")
        String link,
        Long promotionId) {
}
