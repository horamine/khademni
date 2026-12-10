package com.freelance.projectservice.controller;

import com.freelance.projectservice.dto.NotificationDto;
import com.freelance.projectservice.dto.NotificationPage;
import com.freelance.projectservice.security.CurrentUser;
import com.freelance.projectservice.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Notifications of the logged-in user only (the id always comes from the JWT). */
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public NotificationPage mine(@RequestParam(required = false) Integer page,
                                 @RequestParam(required = false) Integer size,
                                 Authentication authentication) {
        return notificationService.list(CurrentUser.id(authentication), page, size);
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount(Authentication authentication) {
        return Map.of("count", notificationService.unreadCount(CurrentUser.id(authentication)));
    }

    @PutMapping("/{id}/read")
    public NotificationDto markRead(@PathVariable Long id, Authentication authentication) {
        return notificationService.markRead(id, CurrentUser.id(authentication));
    }

    @PutMapping("/read-all")
    public Map<String, Integer> markAllRead(Authentication authentication) {
        return notificationService.markAllRead(CurrentUser.id(authentication));
    }
}
