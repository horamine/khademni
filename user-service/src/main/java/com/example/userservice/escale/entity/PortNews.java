package com.example.userservice.escale.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** A piece of news from the port, written by the admin in French and in Arabic. */
@Entity
@Table(name = "escale_port_news")
@Data
public class PortNews {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PortNewsKind kind;

    @Column(length = 140)
    private String titleFr;
    @Column(length = 140)
    private String titleAr;

    @Column(length = 700)
    private String textFr;
    @Column(length = 700)
    private String textAr;

    /** A page of the site ("/standard") or an https address. */
    @Column(length = 300)
    private String link;

    /** The promotion that opens, or whose new members arrive (ARRIVEES). */
    private Long promotionId;

    @Column(nullable = false)
    private Long authorId;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
