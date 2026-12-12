package com.example.userservice.selection.dto;

import jakarta.validation.constraints.NotBlank;

/** Proof of a LINK, VIDEO or TEXT criterion: the URL or the text. FILE criteria use the upload. */
public record ProofRequest(@NotBlank String value) {
}
