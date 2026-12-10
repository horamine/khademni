package com.freelance.projectservice.dto;

import java.util.List;

/** A page of the history, oldest first; hasMore tells if older messages remain. */
public record MessagePage(List<MessageDto> items, boolean hasMore) {
}
