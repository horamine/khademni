package com.freelance.projectservice.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** A text message in a conversation. Stored as typed: the frontend shows it as plain text. */
@Entity
@Table(name = "messages", indexes = {
        @Index(name = "idx_message_conversation", columnList = "conversation_id, id")
})
@Data
public class Message {

    public static final int MAX_LENGTH = 2000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "conversation_id", nullable = false)
    private Long conversationId;

    @Column(name = "sender_id", nullable = false)
    private Long senderId;

    @Column(nullable = false, length = MAX_LENGTH)
    private String content;

    @Column(nullable = false)
    private LocalDateTime sentAt;

    /** When the other participant read it; null while unread. */
    private LocalDateTime readAt;

    @PrePersist
    public void prePersist() {
        if (sentAt == null) sentAt = LocalDateTime.now();
    }
}
