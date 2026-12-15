package com.example.userservice.escale.dto;

import com.example.userservice.escale.entity.PortNewsKind;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;
import java.util.List;

/** A piece of news as the feed shows it; ARRIVEES carries the portraits, never their number. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record NewsView(Long id, PortNewsKind kind, String titleFr, String titleAr, String textFr, String textAr,
                       String link, String promotion, LocalDateTime createdAt, List<Arrival> arrivals) {
}
