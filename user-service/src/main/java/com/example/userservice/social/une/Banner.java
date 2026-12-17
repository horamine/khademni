package com.example.userservice.social.une;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * A banner of « À la une », written and chosen by the admin: a promotion that opens, the talent
 * of the week, a mission. The French texts are required; an Arabic text left empty shows the French one.
 */
@Entity
@Table(name = "social_banners")
@Data
@NoArgsConstructor
public class Banner {

    /** At most 5 banners on the home page at once. */
    public static final int MAX_ACTIVE = 5;

    /** Colour of the card: night (#0E1530), cobalt (#2340A8) or sand (#E9DFCB). */
    public enum Tone { NUIT, COBALT, SABLE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Tone tone;

    @Column(nullable = false, length = 60)
    private String kickerFr;
    @Column(length = 60)
    private String kickerAr;

    @Column(nullable = false, length = 80)
    private String titleFr;
    @Column(length = 80)
    private String titleAr;

    @Column(nullable = false, length = 240)
    private String textFr;
    @Column(length = 240)
    private String textAr;

    @Column(nullable = false, length = 30)
    private String ctaFr;
    @Column(length = 30)
    private String ctaAr;

    /** A path of Khademni (« /missions/12 »): never a link outside. */
    @Column(nullable = false, length = 200)
    private String link;

    /** Order on the home page, the smallest first. */
    @Column(nullable = false)
    private int position;

    @Column(nullable = false)
    private boolean active;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
