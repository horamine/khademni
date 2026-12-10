package com.freelance.projectservice.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** Something that happened for a user, with the page to open. */
@Entity
@Table(name = "notifications", indexes = {
        @Index(name = "idx_notification_user", columnList = "user_id, id")
})
@Data
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private NotificationType type;

    /** Frontend route, e.g. /messages/12 or /client/projects/4. */
    @Column(nullable = false, length = 200)
    private String link;

    /** Project or mission title shown in the text. */
    @Column(length = 200)
    private String title;

    /** Name of who did it (freelancer, company, sender). */
    @Column(length = 150)
    private String actorName;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    private LocalDateTime readAt;
}
