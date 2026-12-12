package com.example.userservice.selection.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Creation or change of a métier by the admin. */
public record TradeRequest(
        @NotBlank @Size(max = 40) @Pattern(regexp = "[A-Z][A-Z0-9_]*", message = "Code en majuscules, chiffres et _.")
        String code,
        @NotBlank @Size(max = 100) String nameFr,
        @NotBlank @Size(max = 100) String nameAr,
        Boolean active) {
}
