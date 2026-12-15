package com.example.userservice.social.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** A publication of the feed (« Fil d'actualité »): a project, a piece of news, a question. */
@Entity
@Table(name = "social_posts", indexes = @Index(name = "idx_post_author", columnList = "authorId"))
@Data
public class Post {

    public static final int MAX_LENGTH = 2000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long authorId;

    @Column(nullable = false, length = MAX_LENGTH)
    private String content;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
