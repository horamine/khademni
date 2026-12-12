package com.example.userservice.selection.entity;

import jakarta.persistence.*;
import lombok.Data;

/** One criterion of the standard of a métier, with the kind of proof expected. */
@Entity
@Table(name = "selection_criteria", indexes = @Index(name = "idx_criteria_trade", columnList = "tradeId, position"))
@Data
public class Criterion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long tradeId;

    /** Display order inside the standard (1, 2, 3...). */
    @Column(nullable = false)
    private int position;

    @Column(nullable = false, length = 200)
    private String titleFr;

    @Column(nullable = false, length = 200)
    private String titleAr;

    @Column(length = 1000)
    private String descriptionFr;

    @Column(length = 1000)
    private String descriptionAr;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ProofType proofType;
}
