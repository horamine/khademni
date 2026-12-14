package com.freelance.projectservice.dto;

import com.freelance.projectservice.entity.Invitation;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** POST /api/invitations: the company invites a freelancer to one of its open projects. */
public record InvitationRequest(
        @NotNull(message = "Le projet est obligatoire.") Long projectId,
        @NotNull(message = "Le freelance est obligatoire.") Long freelancerId,
        @Size(max = Invitation.MESSAGE_MAX_LENGTH, message = "Le message ne doit pas dépasser 1000 caractères.") String message) {
}
