package com.freelance.projectservice.dto;

import com.freelance.projectservice.entity.Message;

import java.time.LocalDateTime;

public record MessageDto(Long id, Long conversationId, Long senderId, String content,
                         LocalDateTime sentAt, LocalDateTime readAt) {

    public static MessageDto of(Message m) {
        return new MessageDto(m.getId(), m.getConversationId(), m.getSenderId(), m.getContent(),
                m.getSentAt(), m.getReadAt());
    }
}
