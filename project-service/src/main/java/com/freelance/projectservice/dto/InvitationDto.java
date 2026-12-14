package com.freelance.projectservice.dto;

import com.freelance.projectservice.entity.Invitation;
import com.freelance.projectservice.entity.InvitationStatus;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** An invitation with what the freelancer and the company need to see about the project. */
public record InvitationDto(Long id, Long projectId, String projectTitle, Double projectBudget, LocalDate projectDeadline,
                            ProjectStatus projectStatus, String tradeCode, Long freelancerId, String freelancerName,
                            Long clientId, String companyName, String message, InvitationStatus status,
                            LocalDateTime createdAt, LocalDateTime answeredAt, Long applicationId) {

    public static InvitationDto of(Invitation i, Project p, String freelancerName, String companyName) {
        return new InvitationDto(i.getId(), i.getProjectId(), p == null ? null : p.getTitle(), p == null ? null : p.getBudget(),
                p == null ? null : p.getDeadline(), p == null ? null : p.getStatus(), p == null ? null : p.getTradeCode(),
                i.getFreelancerId(), freelancerName, i.getClientId(), companyName, i.getMessage(), i.getStatus(),
                i.getCreatedAt(), i.getAnsweredAt(), i.getApplicationId());
    }
}
