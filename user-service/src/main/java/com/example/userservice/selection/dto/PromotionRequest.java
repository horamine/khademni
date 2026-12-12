package com.example.userservice.selection.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.Map;

/**
 * Creation or change of a promotion by the admin.
 * places: trade id -> number of places (1 or more), e.g. {"1": 10, "2": 8}.
 */
public record PromotionRequest(
        @NotBlank @Size(max = 60) String name,
        @NotNull LocalDate opensOn,
        @NotNull LocalDate closesOn,
        @NotEmpty Map<Long, Integer> places) {
}
