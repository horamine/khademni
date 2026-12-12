package com.example.userservice.selection.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;

/**
 * Membership of an admitted freelancer: readable member number, date, métier and promotion.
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

    /** e.g. KH-2027-0042, or KH-F-0007 for a founder. */
    @Column(nullable = false, unique = true, length = 30)
    private String memberNumber;

    private Long tradeId;
    private Long promotionId;
    private Long dossierId;

    @Column(nullable = false)
    private boolean founder;

    @Column(nullable = false)
    private LocalDate admittedOn;
}
