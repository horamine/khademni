package com.example.userservice.social.dto;

import jakarta.validation.constraints.NotBlank;

/** Text of a publication or a comment (its length is checked by the service). */
public record TextRequest(@NotBlank String content) {
}
