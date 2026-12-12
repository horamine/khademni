package com.example.userservice.selection.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** Admission dossier of a freelancer: one per promotion, for one métier. */
@Entity
@Table(name = "selection_dossiers",
        uniqueConstraints = @UniqueConstraint(name = "uk_dossier_freelancer_promotion",
                columnNames = {"freelancerId", "promotionId"}),
        indexes = @Index(name = "idx_dossier_status", columnList = "status"))
@Data
public class Dossier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long freelancerId;

    @Column(nullable = false)
    private Long promotionId;

    @Column(nullable = false)
    private Long tradeId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DossierStatus status = DossierStatus.BROUILLON;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    private LocalDateTime submittedAt;
    private LocalDateTime decidedAt;

    /** Admin's word with the decision, shown to the freelancer. */
    @Column(length = 1000)
    private String decisionComment;

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
