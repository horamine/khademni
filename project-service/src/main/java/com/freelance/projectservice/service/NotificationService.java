package com.freelance.projectservice.service;

import com.freelance.projectservice.dto.NotificationDto;
import com.freelance.projectservice.dto.NotificationPage;
import com.freelance.projectservice.entity.Notification;
import com.freelance.projectservice.entity.NotificationType;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Notifications of a user: stored, then pushed in real time (event NOTIFICATION).
 * Creating one never makes the action that caused it fail: errors are only logged.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 50;

    private final NotificationRepository notificationRepository;
    private final RealtimePublisher realtime;

    public void notify(Long userId, NotificationType type, String link, String title, String actorName) {
        if (userId == null) {
            return;
        }
        try {
            Notification notification = new Notification();
            notification.setUserId(userId);
            notification.setType(type);
            notification.setLink(link);
            notification.setTitle(cut(title, 200));
            notification.setActorName(cut(actorName, 150));
            notification.setCreatedAt(LocalDateTime.now());
            push(notificationRepository.save(notification));
        } catch (Exception e) {
            log.warn("Could not create notification {} for user {}: {}", type, userId, e.toString());
        }
    }

    /**
     * New message: one unread notification per conversation, refreshed (moved to the top)
     * by the next messages instead of piling up.
     */
    public void notifyMessage(Long userId, Long conversationId, String title, String senderName) {
        if (userId == null) {
            return;
        }
        String link = "/messages/" + conversationId;
        try {
            notificationRepository.findFirstByUserIdAndTypeAndLinkAndReadAtIsNull(userId, NotificationType.NEW_MESSAGE, link)
                    .ifPresentOrElse(existing -> {
                        existing.setCreatedAt(LocalDateTime.now());
                        existing.setActorName(cut(senderName, 150));
                        push(notificationRepository.save(existing));
                    }, () -> notify(userId, NotificationType.NEW_MESSAGE, link, title, senderName));
        } catch (Exception e) {
            log.warn("Could not create message notification for user {}: {}", userId, e.toString());
        }
    }

    public NotificationPage list(Long userId, Integer page, Integer size) {
        int pageSize = size == null ? DEFAULT_PAGE_SIZE : Math.max(1, Math.min(size, MAX_PAGE_SIZE));
        int pageNumber = page == null ? 0 : Math.max(0, page);
        List<Notification> found = notificationRepository.findByUserIdOrderByCreatedAtDescIdDesc(userId,
                PageRequest.of(pageNumber, pageSize + 1));
        boolean hasMore = found.size() > pageSize;
        List<NotificationDto> items = found.subList(0, Math.min(pageSize, found.size()))
                .stream().map(NotificationDto::of).toList();
        return new NotificationPage(items, hasMore, unreadCount(userId));
    }

    public long unreadCount(Long userId) {
        return notificationRepository.countByUserIdAndReadAtIsNull(userId);
    }

    /** Only the owner can mark it; for anyone else it does not exist. */
    public NotificationDto markRead(Long id, Long userId) {
        Notification notification = notificationRepository.findById(id)
                .filter(n -> n.getUserId().equals(userId))
                .orElseThrow(() -> new ApiException(ErrorCode.NOTIFICATION_NOT_FOUND));
        if (notification.getReadAt() == null) {
            notification.setReadAt(LocalDateTime.now());
            notification = notificationRepository.save(notification);
        }
        return NotificationDto.of(notification);
    }

    public Map<String, Integer> markAllRead(Long userId) {
        return Map.of("updated", notificationRepository.markAllRead(userId, LocalDateTime.now()));
    }

    private void push(Notification notification) {
        realtime.toUser(notification.getUserId(), "NOTIFICATION", NotificationDto.of(notification));
    }

    private static String cut(String value, int max) {
        if (value == null) return null;
        return value.length() <= max ? value : value.substring(0, max - 1) + "…";
    }
}
