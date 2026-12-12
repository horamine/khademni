package com.freelance.projectservice.dto;

import java.util.List;

/** A page of notifications (newest first) and how many are still unread in all. */
public record NotificationPage(List<NotificationDto> items, boolean hasMore, long unreadCount) {
}
