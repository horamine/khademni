package com.example.userservice.selection.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

/** The 2 examiners chosen by the admin (user ids). */
public record ExaminersRequest(@NotNull List<Long> examinerIds) {
}
