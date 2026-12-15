package com.example.userservice.social.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/** « + Suivre »: a person follows a member or a company. Never counted in the feed. */
@Entity
@Table(name = "social_follows",
        uniqueConstraints = @UniqueConstraint(name = "uk_follow_pair", columnNames = {"followerId", "followedId"}),
        indexes = @Index(name = "idx_follow_follower", columnList = "followerId"))
@Data
@NoArgsConstructor
public class Follow {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long followerId;

    @Column(nullable = false)
    private Long followedId;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public Follow(Long followerId, Long followedId) {
        this.followerId = followerId;
        this.followedId = followedId;
    }

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
