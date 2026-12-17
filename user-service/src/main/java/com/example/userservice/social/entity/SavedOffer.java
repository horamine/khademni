package com.example.userservice.social.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/** An offer kept by someone (the heart of the card): at most once per person. Never counted. */
@Entity
@Table(name = "social_saved_offers",
        uniqueConstraints = @UniqueConstraint(name = "uk_saved_offer_user", columnNames = {"offerId", "userId"}),
        indexes = @Index(name = "idx_saved_offer_user", columnList = "userId"))
@Data
@NoArgsConstructor
public class SavedOffer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long offerId;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public SavedOffer(Long offerId, Long userId) {
        this.offerId = offerId;
        this.userId = userId;
    }

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
