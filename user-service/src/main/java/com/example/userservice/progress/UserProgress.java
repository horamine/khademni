package com.example.userservice.progress;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * One thing a user has already seen or done in the guidance: a step of the start checklist
 * ("checklist.shortlist") or the bubble tour of a page ("tour.freelancer-dashboard").
 * Kept on the server, so the guide is not replayed on another device.
 */
@Entity
@Table(name = "user_progress",
        uniqueConstraints = @UniqueConstraint(name = "uk_user_progress", columnNames = {"userId", "progressKey"}))
@Data
@NoArgsConstructor
public class UserProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 64)
    private String progressKey;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public UserProgress(Long userId, String key) {
        this.userId = userId;
        this.progressKey = key;
    }

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
