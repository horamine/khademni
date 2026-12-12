package com.freelance.projectservice.service;

import com.freelance.projectservice.dto.ConversationDto;
import com.freelance.projectservice.dto.CreateContractRequest;
import com.freelance.projectservice.dto.CreateRatingRequest;
import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.ContractStatus;
import com.freelance.projectservice.entity.Conversation;
import com.freelance.projectservice.entity.Message;
import com.freelance.projectservice.entity.NotificationType;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.entity.Rating;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ContractRepository;
import com.freelance.projectservice.repository.ConversationRepository;
import com.freelance.projectservice.repository.MessageRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import com.freelance.projectservice.repository.RatingRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Each event of the spec sends the right notification, to the right person, with the right link. */
class NotificationTriggersTest {

    static final long CLIENT = 6L;
    static final long FREELANCER = 7L;

    ApplicationRepository applicationRepository = mock(ApplicationRepository.class);
    ProjectRepository projectRepository = mock(ProjectRepository.class);
    ContractRepository contractRepository = mock(ContractRepository.class);
    RatingRepository ratingRepository = mock(RatingRepository.class);
    ProjectService projectService = mock(ProjectService.class);
    UserNameClient names = mock(UserNameClient.class);
    ConversationService conversationService = mock(ConversationService.class);
    NotificationService notifications = mock(NotificationService.class);

    Project project;
    Application application;
    Contract contract;

    @BeforeEach
    void setUp() {
        project = new Project();
        project.setId(4L);
        project.setTitle("Site vitrine");
        project.setClientId(CLIENT);
        project.setStatus(ProjectStatus.OPEN);
        application = new Application();
        application.setId(10L);
        application.setProjectId(4L);
        application.setFreelancerId(FREELANCER);
        application.setStatus("PENDING");
        contract = new Contract();
        contract.setId(20L);
        contract.setProjectId(4L);
        contract.setApplicationId(10L);
        contract.setClientId(CLIENT);
        contract.setFreelancerId(FREELANCER);

        when(names.namesOf(anyCollection())).thenReturn(Map.of(FREELANCER, "Karim", CLIENT, "Sami"));
        when(names.companiesOf(anyCollection())).thenReturn(Map.of(CLIENT, "Dar Sfax"));
        when(projectService.getProjectById(4L)).thenReturn(project);
        when(projectRepository.findById(4L)).thenReturn(Optional.of(project));
        when(projectRepository.findAllById(any())).thenReturn(List.of(project));
        when(applicationRepository.findById(10L)).thenReturn(Optional.of(application));
        when(applicationRepository.save(any(Application.class))).thenAnswer(inv -> inv.getArgument(0));
        when(contractRepository.findById(20L)).thenReturn(Optional.of(contract));
        when(contractRepository.findByApplicationId(10L)).thenReturn(Optional.empty());
        when(contractRepository.findAllById(any())).thenReturn(List.of(contract));
        when(contractRepository.save(any(Contract.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private ApplicationService applications() {
        MembershipClient members = mock(MembershipClient.class);
        when(members.isMember(anyLong())).thenReturn(true);
        return new ApplicationService(applicationRepository, projectService, projectRepository, names,
                conversationService, notifications, members);
    }

    private ContractService contracts() {
        return new ContractService(contractRepository, applicationRepository, projectRepository, names,
                conversationService, notifications);
    }

    @Test
    void newApplicationNotifiesTheCompany() {
        Application incoming = new Application();
        incoming.setProjectId(4L);
        applications().applyToProject(incoming, FREELANCER);
        verify(notifications).notify(CLIENT, NotificationType.NEW_APPLICATION, "/client/projects/4", "Site vitrine", "Karim");
    }

    @Test
    void acceptedOrRejectedApplicationNotifiesTheFreelancer() {
        applications().updateApplicationStatus(10L, "ACCEPTED", CLIENT, false);
        verify(notifications).notify(FREELANCER, NotificationType.APPLICATION_ACCEPTED, "/freelancer/applications", "Site vitrine", null);

        application.setStatus("PENDING");
        applications().updateApplicationStatus(10L, "REJECTED", CLIENT, false);
        verify(notifications).notify(FREELANCER, NotificationType.APPLICATION_REJECTED, "/freelancer/applications", "Site vitrine", null);
    }

    @Test
    void theSameStatusTwiceDoesNotNotifyAgain() {
        application.setStatus("ACCEPTED");
        applications().updateApplicationStatus(10L, "ACCEPTED", CLIENT, false);
        verify(notifications, never()).notify(anyLong(), any(), any(), any(), any());
    }

    @Test
    void contractProposedAcceptedAndCompletedNotifyTheOtherSide() {
        application.setStatus("ACCEPTED");
        CreateContractRequest req = new CreateContractRequest();
        req.setApplicationId(10L);
        contracts().createContract(req, CLIENT);
        verify(notifications).notify(FREELANCER, NotificationType.CONTRACT_PROPOSED, "/freelancer/contracts", "Site vitrine", "Sami");

        contract.setStatus(ContractStatus.PENDING);
        contracts().acceptContract(20L, FREELANCER);
        verify(notifications).notify(CLIENT, NotificationType.CONTRACT_ACCEPTED, "/client/contracts", "Site vitrine", "Karim");

        contracts().completeContract(20L, CLIENT);
        verify(notifications).notify(FREELANCER, NotificationType.CONTRACT_COMPLETED, "/freelancer/contracts", "Site vitrine", "Sami");
    }

    @Test
    void newReviewNotifiesTheFreelancer() {
        contract.setStatus(ContractStatus.COMPLETED);
        when(ratingRepository.findByContractId(20L)).thenReturn(Optional.empty());
        when(ratingRepository.saveAndFlush(any(Rating.class))).thenAnswer(inv -> {
            Rating r = inv.getArgument(0);
            r.setId(1L);
            return r;
        });
        when(ratingRepository.findAllByFreelancerId(FREELANCER)).thenReturn(List.of());
        RatingService ratings = new RatingService(ratingRepository, contractRepository, projectRepository, names,
                mock(RatingSummaryPublisher.class), notifications);
        CreateRatingRequest req = new CreateRatingRequest();
        req.setContractId(20L);
        req.setScore(5);
        ratings.createRating(req, CLIENT);
        verify(notifications).notify(FREELANCER, NotificationType.NEW_RATING, "/freelancers/7", "Site vitrine", "Dar Sfax");
    }

    @Test
    void newMessageNotifiesTheOtherParticipantOnly() {
        Conversation conversation = new Conversation();
        conversation.setId(30L);
        conversation.setClientId(CLIENT);
        conversation.setFreelancerId(FREELANCER);
        ConversationDto dto = new ConversationDto();
        dto.setProjectTitle("Site vitrine");
        dto.setClientName("Dar Sfax");
        dto.setFreelancerName("Karim");
        when(conversationService.checkAccess(30L, FREELANCER, false)).thenReturn(conversation);
        when(conversationService.toDto(conversation, FREELANCER)).thenReturn(dto);
        MessageRepository messageRepository = mock(MessageRepository.class);
        when(messageRepository.save(any(Message.class))).thenAnswer(inv -> inv.getArgument(0));

        MessageService messages = new MessageService(conversationService, mock(ConversationRepository.class),
                messageRepository, new MessageRateLimiter(), mock(RealtimePublisher.class), notifications);
        messages.send(30L, "Bonjour !", FREELANCER, false);

        verify(notifications).notifyMessage(CLIENT, 30L, "Site vitrine", "Karim");
        verify(notifications, never()).notifyMessage(eq(FREELANCER), anyLong(), any(), any());
    }
}
