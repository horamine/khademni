package com.freelance.projectservice.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** A company invites a member of Khademni to one of its open projects; once per project and freelancer. */
@Entity
@Table(name = "invitations",
        uniqueConstraints = @UniqueConstraint(name = "uk_invitation_project_freelancer", columnNames = {"project_id", "freelancer_id"}),
        indexes = @Index(name = "idx_invitation_freelancer", columnList = "freelancer_id"))
@Data
public class Invitation {

    public static final int MESSAGE_MAX_LENGTH = 1000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false)
    private Long projectId;

    @Column(name = "freelancer_id", nullable = false)
    private Long freelancerId;

    /** The company that owns the project. */
    @Column(nullable = false)
    private Long clientId;

    /** Optional word of the company, shown with the invitation and opening the conversation. */
    @Column(length = MESSAGE_MAX_LENGTH)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private InvitationStatus status;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    private LocalDateTime answeredAt;

    /** The application created when the freelancer accepted. */
    private Long applicationId;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
        if (status == null) status = InvitationStatus.PENDING;
    }
}
