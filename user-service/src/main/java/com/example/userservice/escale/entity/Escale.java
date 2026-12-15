package com.example.userservice.escale.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * An escale: the story of a mission told by an admitted member, in three fixed parts
 * ("Khademni sur …", "La réponse", "Ce que j'en garde") with an image or a capture.
 * The texts are stored as written (never as HTML): the frontend shows them as text.
 */
@Entity
@Table(name = "escales", indexes = @Index(name = "ix_escales_author", columnList = "authorId"))
@Data
public class Escale {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long authorId;

    /** "Khademni sur …": the request, in one sentence. */
    @Column(nullable = false, length = 200)
    private String request;

    /** "La réponse": what the member did. */
    @Column(nullable = false, length = 2000)
    private String answer;

    /** "Ce que j'en garde": what the member learned. */
    @Column(nullable = false, length = 1200)
    private String lesson;

    /** Generated name of the stored image (never the name sent by the browser). */
    @Column(length = 80)
    private String imageFile;

    /** Readable by visitors without an account (the 3 latest public escales). */
    @Column(nullable = false)
    private boolean publicEscale = true;

    /** Hidden by the admin: out of the feed for everyone but the admin. */
    @Column(nullable = false)
    private boolean hidden;

    /** Chosen by the admin: shown first in the feed and on the home page. At most one. */
    @Column(nullable = false)
    private boolean featured;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
