package com.freelance.projectservice.dto;

import com.freelance.projectservice.entity.NotificationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** A notification sent by another service (user-service, role SERVICE) for one of its users. */
public record InternalNotificationRequest(
        @NotNull Long userId,
        @NotNull NotificationType type,
        @NotBlank @Size(max = 200) @Pattern(regexp = "/[A-Za-z0-9/_-]*") String link,
        @Size(max = 200) String title) {
}
