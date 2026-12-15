package com.freelance.projectservice.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Exchange between a freelancer and the company of a project. It opens when the
 * freelancer applies (one per application) and follows the contract made from it.
 * A direct conversation (see directKey) links two members without a project.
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

    /** Absent for a direct conversation. */
    @Column(name = "project_id")
    private Long projectId;

    /** Absent for a direct conversation. */
    @Column(name = "application_id", unique = true)
    private Long applicationId;

    /**
     * Direct conversation between two members, opened from an offer or the feed (no project):
     * "smallerId:largerId", so that two people share one direct conversation. clientId holds the
     * person who opened it and freelancerId the other one, whatever their roles.
     */
    @Column(name = "direct_key", unique = true, length = 41)
    private String directKey;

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

    public boolean isDirect() {
        return directKey != null;
    }

    public static String directKey(long a, long b) {
        return Math.min(a, b) + ":" + Math.max(a, b);
    }

    public boolean hasParticipant(Long userId) {
        return userId != null && (userId.equals(clientId) || userId.equals(freelancerId));
    }
}
