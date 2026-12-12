package com.example.userservice.selection.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

/**
 * A promotion (cohort) named after a Tunisian place: Djerba, Carthage, Tabarka...
 * Open from opensOn to closesOn included; periods never overlap, so at most one is open.
 */
@Entity
@Table(name = "selection_promotions")
@Data
public class Promotion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String name;

    @Column(nullable = false)
    private LocalDate opensOn;

    @Column(nullable = false)
    private LocalDate closesOn;

    /** Places per métier: trade id -> number of members this promotion can admit. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "selection_promotion_places", joinColumns = @JoinColumn(name = "promotion_id"))
    @MapKeyColumn(name = "trade_id")
    @Column(name = "places", nullable = false)
    private Map<Long, Integer> places = new HashMap<>();

    public boolean isOpenOn(LocalDate day) {
        return !day.isBefore(opensOn) && !day.isAfter(closesOn);
    }
}
