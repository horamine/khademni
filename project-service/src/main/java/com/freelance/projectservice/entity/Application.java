package com.freelance.projectservice.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "applications")
@Data
public class Application {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Le projet est obligatoire.")
    private Long projectId;
    private Long freelancerId; // référence au freelancer dans user-service

    @Size(max = 3000, message = "La lettre de motivation ne doit pas dépasser 3000 caractères.")
    @Column(length = 3000)
    private String coverLetter;

    @Positive(message = "Le budget proposé doit être positif.")
    private Double proposedBudget;

    private LocalDateTime appliedAt;
    private String status; // PENDING, ACCEPTED, REJECTED

    @PrePersist
    public void prePersist() {
        appliedAt = LocalDateTime.now();
        if (status == null) status = "PENDING";
    }
}