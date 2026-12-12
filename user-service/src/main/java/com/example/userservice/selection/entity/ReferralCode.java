package com.example.userservice.selection.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * A referral code given to an admitted member (3 each), usable once. The freelancer who uses it
 * becomes "parrainé": examiners see it, but it never admits anyone by itself.
 */
@Entity
@Table(name = "selection_referral_codes", indexes = @Index(name = "idx_referral_sponsor", columnList = "sponsorId"))
@Data
public class ReferralCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** e.g. K7QM-X2PD (no 0/O, 1/I to avoid mistakes when typing). */
    @Column(nullable = false, unique = true, length = 12)
    private String code;

    @Column(nullable = false)
    private Long sponsorId;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    /** The filleul: a freelancer has one sponsor at most. */
    @Column(unique = true)
    private Long usedById;

    private LocalDateTime usedAt;

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
