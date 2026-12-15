package com.freelance.projectservice.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ConversationDto {
    private Long id;
    /** Direct conversation between two members (no project nor application). */
    private boolean direct;
    private Long projectId;
    private String projectTitle;
    private Long applicationId;
    private Long contractId;
    private Long clientId;
    /** Company name of the client (its own name when it gave no company). */
    private String clientName;
    private Long freelancerId;
    private String freelancerName;
    private LocalDateTime createdAt;
    private LocalDateTime lastMessageAt;
    private String lastMessagePreview;
    private Long lastSenderId;
    /** Messages of the other participant that the current user has not read yet. */
    private long unreadCount;
}
