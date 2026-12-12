package com.example.userservice.selection.dto;

import com.example.userservice.selection.entity.Decision;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Decision of the admin on a dossier in examination, with an optional word for the freelancer. */
public record DecisionRequest(@NotNull Decision decision, @Size(max = 1000) String comment) {
}
