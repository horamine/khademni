package com.example.userservice.escale.dto;

import jakarta.validation.constraints.NotNull;

/** Admin: hide or show again an escale, put it « à la une » or take it off. */
public record FlagRequest(@NotNull Boolean value) {
}
