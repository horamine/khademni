package com.example.userservice.social.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * An offer of a member (« Offres des membres »): a service told in the first person
 * (« Je crée ton site vitrine… »), in a métier, from a price in dinars.
 */
@Entity
@Table(name = "social_offers", indexes = {
        @Index(name = "idx_offer_freelancer", columnList = "freelancerId"),
        @Index(name = "idx_offer_trade", columnList = "tradeId")
})
@Data
public class Offer {

    /** Offers a member can show at the same time. */
    public static final int MAX_PER_MEMBER = 5;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long freelancerId;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false)
    private Long tradeId;

    /** « À partir de … DT »: dinars, no decimals. */
    @Column(nullable = false)
    private Integer priceFrom;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
