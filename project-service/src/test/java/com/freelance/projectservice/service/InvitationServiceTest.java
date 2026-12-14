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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class InvitationServiceTest {

    private static final long CLIENT = 6L;
    private static final long MEMBER = 31L;

    private InvitationRepository invitations;
    private ProjectService projectService;
    private ApplicationRepository applications;
    private ConversationService conversationService;
    private MessageRepository messages;
    private NotificationService notifications;
    private MembershipClient membership;
    private ProjectRepository projectRepository;
    private InvitationService service;
    private Project project;

    @BeforeEach
    void setUp() {
        invitations = mock(InvitationRepository.class);
        projectService = mock(ProjectService.class);
        projectRepository = mock(ProjectRepository.class);
        applications = mock(ApplicationRepository.class);
        conversationService = mock(ConversationService.class);
        ConversationRepository conversations = mock(ConversationRepository.class);
        messages = mock(MessageRepository.class);
        notifications = mock(NotificationService.class);
        membership = mock(MembershipClient.class);
        UserNameClient names = mock(UserNameClient.class);
        when(names.namesOf(anyCollection())).thenReturn(Map.of(MEMBER, "Yasmine Trabelsi"));
        when(names.companiesOf(anyCollection())).thenReturn(Map.of(CLIENT, "Dar Sfax"));
        service = new InvitationService(invitations, projectService, projectRepository, applications, conversationService,
                conversations, messages, notifications, membership, names);

        project = new Project();
        project.setId(4L);
        project.setTitle("Site vitrine");
        project.setClientId(CLIENT);
        project.setStatus(ProjectStatus.OPEN);
        project.setBudget(1500.0);
        when(projectService.getProjectById(4L)).thenReturn(project);
        when(projectRepository.findById(4L)).thenReturn(Optional.of(project));
        when(membership.isMember(MEMBER)).thenReturn(true);
        when(invitations.saveAndFlush(any(Invitation.class))).thenAnswer(inv -> {
            Invitation i = inv.getArgument(0);
            i.setId(50L);
            i.prePersist();
            return i;
        });
        when(applications.save(any(Application.class))).thenAnswer(inv -> {
            Application a = inv.getArgument(0);
            a.setId(70L);
            return a;
        });
        Conversation conversation = new Conversation();
        conversation.setId(90L);
        when(conversationService.openFor(any(), any())).thenReturn(conversation);
    }

    private static InvitationRequest request(String message) {
        return new InvitationRequest(4L, MEMBER, message);
    }

    private static ErrorCode codeOf(Runnable call) {
        return catchThrowableOfType(ApiException.class, call::run).getCode();
    }

    private Invitation pending() {
        Invitation i = new Invitation();
        i.setId(50L);
        i.setProjectId(4L);
        i.setFreelancerId(MEMBER);
        i.setClientId(CLIENT);
        i.setMessage("Votre portfolio nous plaît.");
        i.setStatus(InvitationStatus.PENDING);
        i.setCreatedAt(LocalDateTime.of(2026, 12, 14, 9, 0));
        when(invitations.findById(50L)).thenReturn(Optional.of(i));
        return i;
    }

    // ---- invite ----

    @Test
    void aCompanyInvitesAMemberToItsOpenProject() {
        InvitationDto dto = service.invite(request("  Votre portfolio nous plaît.  "), CLIENT);

        assertThat(dto.status()).isEqualTo(InvitationStatus.PENDING);
        assertThat(dto.message()).isEqualTo("Votre portfolio nous plaît.");
        assertThat(dto.companyName()).isEqualTo("Dar Sfax");
        verify(notifications).notify(MEMBER, NotificationType.INVITATION_RECEIVED, "/freelancer/invitations", "Site vitrine", "Dar Sfax");
    }

    @Test
    void theMessageIsOptional() {
        assertThat(service.invite(request("   "), CLIENT).message()).isNull();
    }

    @Test
    void aNonMemberCannotBeInvited() {
        when(membership.isMember(32L)).thenReturn(false);
        assertThat(codeOf(() -> service.invite(new InvitationRequest(4L, 32L, null), CLIENT))).isEqualTo(ErrorCode.INVITEE_NOT_MEMBER);
        verify(invitations, never()).saveAndFlush(any());
        verifyNoInteractions(notifications);
    }

    @Test
    void noInvitationToAClosedProject() {
        project.setStatus(ProjectStatus.IN_PROGRESS);
        assertThat(codeOf(() -> service.invite(request(null), CLIENT))).isEqualTo(ErrorCode.PROJECT_NOT_OPEN);
        verify(invitations, never()).saveAndFlush(any());
    }

    @Test
    void theSameFreelancerIsNotInvitedTwiceToTheSameProject() {
        when(invitations.existsByProjectIdAndFreelancerId(4L, MEMBER)).thenReturn(true);
        assertThat(codeOf(() -> service.invite(request(null), CLIENT))).isEqualTo(ErrorCode.ALREADY_INVITED);
        verify(invitations, never()).saveAndFlush(any());
    }

    @Test
    void twoInvitationsAtTheSameMomentKeepOne() {
        when(invitations.saveAndFlush(any())).thenThrow(new org.springframework.dao.DataIntegrityViolationException("uk"));
        assertThat(codeOf(() -> service.invite(request(null), CLIENT))).isEqualTo(ErrorCode.ALREADY_INVITED);
    }

    @Test
    void aFreelancerWhoAlreadyAppliedIsNotInvited() {
        when(applications.existsByProjectIdAndFreelancerId(4L, MEMBER)).thenReturn(true);
        assertThat(codeOf(() -> service.invite(request(null), CLIENT))).isEqualTo(ErrorCode.INVITEE_ALREADY_APPLIED);
    }

    @Test
    void onlyTheOwnerOfTheProjectInvites() {
        doThrow(new ApiException(ErrorCode.PROJECT_NOT_OWNED)).when(projectService).checkOwner(project, 99L, false);
        assertThat(codeOf(() -> service.invite(request(null), 99L))).isEqualTo(ErrorCode.PROJECT_NOT_OWNED);
        verify(invitations, never()).saveAndFlush(any());
    }

    // ---- accept ----

    @Test
    void acceptingCreatesTheApplicationAndTheConversation() {
        Invitation invitation = pending();

        InvitationDto dto = service.accept(50L, MEMBER);

        ArgumentCaptor<Application> application = ArgumentCaptor.forClass(Application.class);
        verify(applications).save(application.capture());
        assertThat(application.getValue().getProjectId()).isEqualTo(4L);
        assertThat(application.getValue().getFreelancerId()).isEqualTo(MEMBER);
        assertThat(application.getValue().getStatus()).isEqualTo("PENDING");
        verify(conversationService).openFor(application.getValue(), project);
        // The word of the company opens the conversation
        ArgumentCaptor<Message> message = ArgumentCaptor.forClass(Message.class);
        verify(messages).save(message.capture());
        assertThat(message.getValue().getConversationId()).isEqualTo(90L);
        assertThat(message.getValue().getSenderId()).isEqualTo(CLIENT);
        assertThat(message.getValue().getContent()).isEqualTo("Votre portfolio nous plaît.");

        assertThat(invitation.getStatus()).isEqualTo(InvitationStatus.ACCEPTED);
        assertThat(dto.applicationId()).isEqualTo(70L);
        assertThat(invitation.getAnsweredAt()).isNotNull();
        verify(notifications).notify(CLIENT, NotificationType.INVITATION_ACCEPTED, "/client/projects/4", "Site vitrine", "Yasmine Trabelsi");
    }

    @Test
    void noApplicationIfTheProjectClosedInTheMeantime() {
        Invitation invitation = pending();
        project.setStatus(ProjectStatus.CLOSED);
        assertThat(codeOf(() -> service.accept(50L, MEMBER))).isEqualTo(ErrorCode.PROJECT_NOT_OPEN);
        verify(applications, never()).save(any());
        assertThat(invitation.getStatus()).isEqualTo(InvitationStatus.PENDING);
    }

    @Test
    void onlyTheInvitedFreelancerAnswers() {
        pending();
        assertThat(codeOf(() -> service.accept(50L, 32L))).isEqualTo(ErrorCode.INVITATION_NOT_YOURS);
        assertThat(codeOf(() -> service.decline(50L, 32L))).isEqualTo(ErrorCode.INVITATION_NOT_YOURS);
        verify(applications, never()).save(any());
    }

    @Test
    void anInvitationIsAnsweredOnce() {
        pending().setStatus(InvitationStatus.DECLINED);
        assertThat(codeOf(() -> service.accept(50L, MEMBER))).isEqualTo(ErrorCode.INVITATION_ALREADY_ANSWERED);
        assertThat(codeOf(() -> service.decline(50L, MEMBER))).isEqualTo(ErrorCode.INVITATION_ALREADY_ANSWERED);
    }

    @Test
    void anUnknownInvitationIsNotFound() {
        when(invitations.findById(anyLong())).thenReturn(Optional.empty());
        assertThat(codeOf(() -> service.accept(51L, MEMBER))).isEqualTo(ErrorCode.INVITATION_NOT_FOUND);
    }

    // ---- decline ----

    @Test
    void decliningTellsTheCompany() {
        Invitation invitation = pending();

        service.decline(50L, MEMBER);

        assertThat(invitation.getStatus()).isEqualTo(InvitationStatus.DECLINED);
        verify(applications, never()).save(any());
        verify(notifications).notify(eq(CLIENT), eq(NotificationType.INVITATION_DECLINED), eq("/client/projects/4"),
                eq("Site vitrine"), eq("Yasmine Trabelsi"));
    }

    @Test
    void theFreelancerSeesTheirInvitationsWithTheProject() {
        Invitation invitation = pending();
        when(invitations.findByFreelancerIdOrderByIdDesc(MEMBER)).thenReturn(List.of(invitation));
        when(projectRepository.findAllById(any())).thenReturn(List.of(project));
        List<InvitationDto> list = service.received(MEMBER);
        assertThat(list).hasSize(1);
        assertThat(list.get(0).projectTitle()).isEqualTo("Site vitrine");
        assertThat(list.get(0).companyName()).isEqualTo("Dar Sfax");
        assertThat(list.get(0).message()).isEqualTo("Votre portfolio nous plaît.");
    }
}
