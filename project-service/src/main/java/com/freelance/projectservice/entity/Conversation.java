package com.freelance.projectservice.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Exchange between a freelancer and the company of a project. It opens when the
 * freelancer applies (one per application) and follows the contract made from it.
 * Only these two people (and an admin) can read it or write in it.
 */
@Entity
@Table(name = "conversations", indexes = {
        @Index(name = "idx_conversation_client", columnList = "client_id"),
        @Index(name = "idx_conversation_freelancer", columnList = "freelancer_id")
})
@Data
public class Conversation {

    public static final int PREVIEW_LENGTH = 200;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false)
    private Long projectId;

    @Column(name = "application_id", nullable = false, unique = true)
    private Long applicationId;

    /** Set when a contract is created from the application. */
    @Column(name = "contract_id")
    private Long contractId;

    @Column(name = "client_id", nullable = false)
    private Long clientId;

    @Column(name = "freelancer_id", nullable = false)
    private Long freelancerId;

    private LocalDateTime createdAt;

    /** Last message, kept here so that the list of conversations needs no extra query. */
    private LocalDateTime lastMessageAt;

    @Column(length = PREVIEW_LENGTH)
    private String lastMessagePreview;

    private Long lastSenderId;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
    }

    public boolean hasParticipant(Long userId) {
        return userId != null && (userId.equals(clientId) || userId.equals(freelancerId));
    }
}
