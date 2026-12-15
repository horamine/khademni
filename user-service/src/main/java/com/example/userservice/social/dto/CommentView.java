package com.example.userservice.social.dto;

import java.time.LocalDateTime;

/** A comment; mine: written by the reader (who can delete it). */
public record CommentView(Long id, Author author, String content, LocalDateTime createdAt, boolean mine) {
}
