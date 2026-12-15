package com.example.userservice.social.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** A comment under a publication. */
@Entity
@Table(name = "social_post_comments", indexes = @Index(name = "idx_comment_post", columnList = "postId"))
@Data
public class PostComment {

    public static final int MAX_LENGTH = 1000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long postId;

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
