package com.example.userservice.selection.entity;

import jakarta.persistence.*;
import lombok.Data;

/** A métier of the selection (e.g. Développeur front-end), named in French and in Arabic. Managed by the admin. */
@Entity
@Table(name = "selection_trades")
@Data
public class Trade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Stable code, e.g. FRONTEND_DEV. */
    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(nullable = false, length = 100)
    private String nameFr;

    @Column(nullable = false, length = 100)
    private String nameAr;

    /** An inactive métier is kept for its history but takes no new dossier. */
    @Column(nullable = false)
    private boolean active = true;
}
