package com.example.userservice.selection.dto;

import com.example.userservice.selection.entity.Decision;
import com.example.userservice.selection.entity.Verdict;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Review of an examiner: one opinion for every criterion of the standard, and a recommendation. */
public record ReviewRequest(
        @NotNull Decision recommendation,
        @Size(max = 2000) String comment,
        @NotNull @Valid List<Opinion> opinions) {

    public record Opinion(@NotNull Long criterionId, @NotNull Verdict verdict, @Size(max = 1000) String comment) {
    }
}
