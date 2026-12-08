package com.freelance.projectservice.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import java.time.LocalDate;

@Data
public class CreateContractRequest {
    @NotNull(message = "La candidature est obligatoire.")
    private Long applicationId;
    private LocalDate startDate;
    private LocalDate endDate;
    @Positive(message = "Le montant doit être positif.")
    private Double payment;
}
