package com.example.userservice.selection.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** The proof given for one criterion of a dossier: a link, a video link, a text or a stored file. */
@Entity
@Table(name = "selection_proofs",
        uniqueConstraints = @UniqueConstraint(name = "uk_proof_dossier_criterion", columnNames = {"dossierId", "criterionId"}))
@Data
public class Proof {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long dossierId;

    @Column(nullable = false)
    private Long criterionId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ProofType type;

    /** URL (LINK, VIDEO) or text (TEXT). */
    @Column(name = "proof_value", length = 4000)
    private String value;

    /** Generated name of the stored file (FILE); never the name sent by the browser. */
    @Column(length = 80)
    private String fileName;

    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = LocalDateTime.now();
    }
}
