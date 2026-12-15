package com.example.userservice.social.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/** « Signaler » a publication: one report per person, read by the admin. */
@Entity
@Table(name = "social_post_reports",
        uniqueConstraints = @UniqueConstraint(name = "uk_report_post_user", columnNames = {"postId", "reporterId"}))
@Data
@NoArgsConstructor
public class PostReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long postId;

    @Column(nullable = false)
    private Long reporterId;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public PostReport(Long postId, Long reporterId) {
        this.postId = postId;
        this.reporterId = reporterId;
    }

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
