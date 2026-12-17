package com.example.userservice.social.dto;

import java.time.LocalDateTime;

/**
 * A round of the stories: someone who used Khademni in the last 24 hours.
 *
 * @param activeAt  last use, to the 5 minutes
 * @param following followed by the reader (shown first)
 */
public record StoryView(Author author, LocalDateTime activeAt, boolean following) {
}
