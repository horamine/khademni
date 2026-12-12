package com.example.userservice.selection.dto;

import jakarta.validation.constraints.NotNull;

/** A freelancer opens a dossier in the open promotion, for one métier. */
public record DossierRequest(@NotNull Long tradeId) {
}
