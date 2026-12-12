package com.freelance.projectservice.controller;

import com.freelance.projectservice.dto.InternalNotificationRequest;
import com.freelance.projectservice.dto.NotificationDto;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.dto.NotificationPage;
import com.freelance.projectservice.security.CurrentUser;
import com.freelance.projectservice.service.NotificationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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

    /**
     * Notification of the selection, created by user-service (role SERVICE, token signed with the
     * shared JWT secret): dossier received, in examination, decision. Only the ADMISSION_* types.
     */
    @PostMapping("/internal")
    @PreAuthorize("hasRole('SERVICE')")
    public ResponseEntity<Void> internal(@Valid @RequestBody InternalNotificationRequest request) {
        if (!request.type().isAdmission()) {
            throw new ApiException(ErrorCode.NOTIFICATION_TYPE_INVALID);
        }
        notificationService.notify(request.userId(), request.type(), request.link(), request.title(), null);
        return ResponseEntity.accepted().build();
    }

    @PutMapping("/read-all")
    public Map<String, Integer> markAllRead(Authentication authentication) {
        return notificationService.markAllRead(CurrentUser.id(authentication));
    }
}
