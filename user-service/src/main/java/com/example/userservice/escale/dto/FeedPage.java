package com.example.userservice.escale.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/**
 * One page of the feed. No total and no page count: the reader asks for the previous
 * escales with {@code nextBefore} while it is not null.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record FeedPage(EscaleView featured, List<FeedItem> items, Long nextBefore) {
}
