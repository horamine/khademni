package com.example.userservice.selection.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** The examination of a dossier by one of its 2 examiners: an opinion per criterion and a recommendation. */
@Entity
@Table(name = "selection_reviews",
        uniqueConstraints = @UniqueConstraint(name = "uk_review_dossier_examiner", columnNames = {"dossierId", "examinerId"}),
        indexes = @Index(name = "idx_review_examiner", columnList = "examinerId"))
@Data
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long dossierId;

    @Column(nullable = false)
    private Long examinerId;

    @Column(nullable = false)
    private LocalDateTime assignedAt;

    /** Null until the examiner sends the review. */
    @Enumerated(EnumType.STRING)
    @Column(length = 12)
    private Decision recommendation;

    @Column(length = 2000)
    private String comment;

    private LocalDateTime submittedAt;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "selection_review_opinions", joinColumns = @JoinColumn(name = "review_id"))
    @OrderColumn(name = "position")
    private List<CriterionOpinion> opinions = new ArrayList<>();

    public boolean isSubmitted() {
        return submittedAt != null;
    }
}
