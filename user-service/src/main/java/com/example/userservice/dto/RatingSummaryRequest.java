package com.example.userservice.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/** Rating summary pushed by project-service after each new rating. */
@Data
public class RatingSummaryRequest {
    @NotNull
    @Min(0)
    @Max(5)
    private Double average;

    @NotNull
    @Min(0)
    private Integer count;
}
