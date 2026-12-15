package com.example.userservice.selection.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;

/**
 * Membership of an admitted freelancer: member number (in the order of admission), date, métier and promotion.
 * Founders (accounts that existed before the selection) have no métier nor promotion.
 */
@Entity
@Table(name = "selection_memberships")
@Data
public class Membership {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long userId;

    /** e.g. KH-2027-0042: year of admission and {@link #memberSeq}. */
    @Column(nullable = false, unique = true, length = 30)
    private String memberNumber;

    /** Number in the order of admission, from the member_number_seq sequence; never given twice. */
    @Column(unique = true)
    private Long memberSeq;

    private Long tradeId;
    private Long promotionId;
    private Long dossierId;

    @Column(nullable = false)
    private boolean founder;

    @Column(nullable = false)
    private LocalDate admittedOn;
}
