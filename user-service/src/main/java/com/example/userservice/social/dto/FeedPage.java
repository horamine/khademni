package com.example.userservice.social.dto;

import java.util.List;

/** A page of the feed, newest first; hasMore: ask again with before = id of the last item. */
public record FeedPage(List<PostView> items, boolean hasMore) {
}
