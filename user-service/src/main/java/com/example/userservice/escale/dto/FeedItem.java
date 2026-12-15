package com.example.userservice.escale.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/** An item of the feed: an escale, or a piece of news from the port. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record FeedItem(String type, EscaleView escale, NewsView news) {

    public static FeedItem escale(EscaleView escale) {
        return new FeedItem("ESCALE", escale, null);
    }

    public static FeedItem news(NewsView news) {
        return new FeedItem("NEWS", null, news);
    }
}
