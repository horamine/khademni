package com.example.userservice.selection.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;

/** A code of the logged-in member; usedBy is the filleul's name once used. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ReferralCodeView(String code, boolean used, String usedBy, LocalDateTime usedAt) {
}
