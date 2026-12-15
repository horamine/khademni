package com.example.userservice.escale.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;

/**
 * An escale as the reader sees it. {@code inspiredCount} is only sent to the author:
 * nobody else sees how many people were inspired.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record EscaleView(Long id, String request, String answer, String lesson, String imageUrl,
                         boolean publicEscale, boolean featured, boolean hidden,
                         LocalDateTime createdAt, EscaleAuthor author,
                         boolean mine, boolean inspiredByMe, Integer inspiredCount) {
}
