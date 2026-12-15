package com.example.userservice.social.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** A new offer: « Je … », its métier and its starting price in dinars. */
public record OfferRequest(
        @NotBlank @Size(min = 8, max = 120) String title,
        @NotNull Long tradeId,
        @NotNull @Min(10) @Max(1_000_000) Integer priceFrom) {
}
