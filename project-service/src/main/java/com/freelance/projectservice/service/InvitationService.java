package com.freelance.projectservice.service;

import com.freelance.projectservice.dto.InvitationDto;
import com.freelance.projectservice.dto.InvitationRequest;
import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Conversation;
import com.freelance.projectservice.entity.Invitation;
import com.freelance.projectservice.entity.InvitationStatus;
import com.freelance.projectservice.entity.Message;
import com.freelance.projectservice.entity.NotificationType;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ConversationRepository;
import com.freelance.projectservice.repository.InvitationRepository;
import com.freelance.projectservice.repository.MessageRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Invitations to a mission. Rules:
 * <ul>
 *   <li>only the company that owns the project invites, and only to an open project;</li>
 *   <li>only members admitted by the selection (or founders) can be invited;</li>
 *   <li>once per project and freelancer, and not a freelancer who already applied;</li>
 *   <li>accepting creates the application (with its conversation), if the project is still open.</li>
 * </ul>
 * Each step notifies the other side.
 */
@Service
@RequiredArgsConstructor
public class InvitationService {

    static final String FREELANCER_LINK = "/freelancer/invitations";

    private final InvitationRepository invitationRepository;
    private final ProjectService projectService;
    private final ProjectRepository projectRepository;
    private final ApplicationRepository applicationRepository;
    private final ConversationService conversationService;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final NotificationService notificationService;
    private final MembershipClient membershipClient;
    private final UserNameClient userNameClient;

    @Transactional
    public InvitationDto invite(InvitationRequest request, Long clientId) {
        Project project = projectService.getProjectById(request.projectId());
        projectService.checkOwner(project, clientId, false);
        if (project.getStatus() != ProjectStatus.OPEN) {
            throw new ApiException(ErrorCode.PROJECT_NOT_OPEN);
        }
        Long freelancerId = request.freelancerId();
        if (invitationRepository.existsByProjectIdAndFreelancerId(project.getId(), freelancerId)) {
            throw new ApiException(ErrorCode.ALREADY_INVITED);
        }
        if (applicationRepository.existsByProjectIdAndFreelancerId(project.getId(), freelancerId)) {
            throw new ApiException(ErrorCode.INVITEE_ALREADY_APPLIED);
        }
        if (!membershipClient.isMember(freelancerId)) {
            throw new ApiException(ErrorCode.INVITEE_NOT_MEMBER);
        }

        Invitation invitation = new Invitation();
        invitation.setProjectId(project.getId());
        invitation.setFreelancerId(freelancerId);
        invitation.setClientId(project.getClientId());
        invitation.setMessage(blankToNull(request.message()));
        Invitation saved;
        try {
            saved = invitationRepository.saveAndFlush(invitation);
        } catch (DataIntegrityViolationException e) {
            // Sent twice at the same moment: the unique key keeps one
            throw new ApiException(ErrorCode.ALREADY_INVITED);
        }
        String company = companyName(project.getClientId());
        notificationService.notify(freelancerId, NotificationType.INVITATION_RECEIVED, FREELANCER_LINK, project.getTitle(), company);
        return InvitationDto.of(saved, project, freelancerName(freelancerId), company);
    }

    /** The invitations a freelancer received, newest first. */
    public List<InvitationDto> received(Long freelancerId) {
        return toDtos(invitationRepository.findByFreelancerIdOrderByIdDesc(freelancerId));
    }

    /**
     * The invitations a company sent to one freelancer (to know which projects are left),
     * or to everyone when no freelancer is given (its start checklist and dashboard).
     */
    public List<InvitationDto> sentTo(Long clientId, Long freelancerId) {
        return toDtos(freelancerId == null
                ? invitationRepository.findByClientIdOrderByIdDesc(clientId)
                : invitationRepository.findByClientIdAndFreelancerIdOrderByIdDesc(clientId, freelancerId));
    }

    @Transactional
    public InvitationDto accept(Long id, Long freelancerId) {
        Invitation invitation = pendingInvitationOf(id, freelancerId);
        Project project = projectService.getProjectById(invitation.getProjectId());
        if (project.getStatus() != ProjectStatus.OPEN) {
            throw new ApiException(ErrorCode.PROJECT_NOT_OPEN);
        }
        if (applicationRepository.existsByProjectIdAndFreelancerId(project.getId(), freelancerId)) {
            throw new ApiException(ErrorCode.ALREADY_APPLIED);
        }
        if (!membershipClient.isMember(freelancerId)) {
            throw new ApiException(ErrorCode.MEMBERSHIP_REQUIRED);
        }

        Application application = new Application();
        application.setProjectId(project.getId());
        application.setFreelancerId(freelancerId);
        application.setStatus("PENDING");
        Application saved = applicationRepository.save(application);
        Conversation conversation = conversationService.openFor(saved, project);
        openWithTheMessage(conversation, invitation);

        invitation.setStatus(InvitationStatus.ACCEPTED);
        invitation.setAnsweredAt(LocalDateTime.now());
        invitation.setApplicationId(saved.getId());
        invitationRepository.save(invitation);

        String freelancer = freelancerName(freelancerId);
        notificationService.notify(project.getClientId(), NotificationType.INVITATION_ACCEPTED,
                "/client/projects/" + project.getId(), project.getTitle(), freelancer);
        return InvitationDto.of(invitation, project, freelancer, companyName(project.getClientId()));
    }

    @Transactional
    public InvitationDto decline(Long id, Long freelancerId) {
        Invitation invitation = pendingInvitationOf(id, freelancerId);
        invitation.setStatus(InvitationStatus.DECLINED);
        invitation.setAnsweredAt(LocalDateTime.now());
        invitationRepository.save(invitation);
        Project project = projectRepository.findById(invitation.getProjectId()).orElse(null);
        String freelancer = freelancerName(freelancerId);
        notificationService.notify(invitation.getClientId(), NotificationType.INVITATION_DECLINED,
                "/client/projects/" + invitation.getProjectId(), project == null ? null : project.getTitle(), freelancer);
        return InvitationDto.of(invitation, project, freelancer, companyName(invitation.getClientId()));
    }

    private Invitation pendingInvitationOf(Long id, Long freelancerId) {
        Invitation invitation = invitationRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.INVITATION_NOT_FOUND));
        if (!invitation.getFreelancerId().equals(freelancerId)) {
            throw new ApiException(ErrorCode.INVITATION_NOT_YOURS);
        }
        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new ApiException(ErrorCode.INVITATION_ALREADY_ANSWERED);
        }
        return invitation;
    }

    /** The word of the company becomes the first message of the conversation. */
    private void openWithTheMessage(Conversation conversation, Invitation invitation) {
        if (invitation.getMessage() == null || conversation.getLastMessageAt() != null) {
            return;
        }
        Message message = new Message();
        message.setConversationId(conversation.getId());
        message.setSenderId(invitation.getClientId());
        message.setContent(invitation.getMessage());
        message.setSentAt(invitation.getCreatedAt());
        // The freelancer read it with the invitation
        message.setReadAt(LocalDateTime.now());
        messageRepository.save(message);
        conversation.setLastMessageAt(message.getSentAt());
        conversation.setLastMessagePreview(MessageService.preview(message.getContent()));
        conversation.setLastSenderId(invitation.getClientId());
        conversationRepository.save(conversation);
    }

    private List<InvitationDto> toDtos(List<Invitation> invitations) {
        if (invitations.isEmpty()) {
            return List.of();
        }
        Map<Long, Project> projects = projectRepository.findAllById(invitations.stream().map(Invitation::getProjectId).toList())
                .stream().collect(Collectors.toMap(Project::getId, Function.identity()));
        Map<Long, String> freelancers = userNameClient.namesOf(invitations.stream().map(Invitation::getFreelancerId).toList());
        Map<Long, String> companies = userNameClient.companiesOf(invitations.stream().map(Invitation::getClientId).toList());
        return invitations.stream()
                .map(i -> InvitationDto.of(i, projects.get(i.getProjectId()), freelancers.get(i.getFreelancerId()),
                        companies.get(i.getClientId())))
                .toList();
    }

    private String freelancerName(Long id) {
        return userNameClient.namesOf(List.of(id)).get(id);
    }

    private String companyName(Long id) {
        return userNameClient.companiesOf(List.of(id)).get(id);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
