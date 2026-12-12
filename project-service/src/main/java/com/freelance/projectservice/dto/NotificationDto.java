package com.freelance.projectservice.dto;

import com.freelance.projectservice.entity.Notification;
import com.freelance.projectservice.entity.NotificationType;

import java.time.LocalDateTime;

public record NotificationDto(Long id, NotificationType type, String link, String title, String actorName,
                              LocalDateTime createdAt, LocalDateTime readAt) {

    public static NotificationDto of(Notification n) {
        return new NotificationDto(n.getId(), n.getType(), n.getLink(), n.getTitle(), n.getActorName(),
                n.getCreatedAt(), n.getReadAt());
    }
}
