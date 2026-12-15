package com.example.userservice.social.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/** « J'aime » on a publication: at most one per person. Never counted in the feed. */
@Entity
@Table(name = "social_post_likes",
        uniqueConstraints = @UniqueConstraint(name = "uk_like_post_user", columnNames = {"postId", "userId"}))
@Data
@NoArgsConstructor
public class PostLike {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long postId;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public PostLike(Long postId, Long userId) {
        this.postId = postId;
        this.userId = userId;
    }

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
