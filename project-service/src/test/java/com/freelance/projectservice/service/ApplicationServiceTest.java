package com.freelance.projectservice.service;

import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ApplicationServiceTest {

    private static final long FREELANCER_ID = 7L;

    private ApplicationRepository applicationRepository;
    private ProjectService projectService;
    private ApplicationService service;
    private ConversationService conversationService;
    private NotificationService notificationService;
    private MembershipClient membershipClient;
    private Project project;

    @BeforeEach
    void setUp() {
        applicationRepository = mock(ApplicationRepository.class);
        projectService = mock(ProjectService.class);
        ProjectRepository projectRepository = mock(ProjectRepository.class);
        UserNameClient userNameClient = mock(UserNameClient.class);
        when(userNameClient.namesOf(anyCollection())).thenReturn(Map.of(FREELANCER_ID, "Karim Freelance"));
        conversationService = mock(ConversationService.class);
        notificationService = mock(NotificationService.class);
        membershipClient = mock(MembershipClient.class);
        when(membershipClient.isMember(FREELANCER_ID)).thenReturn(true);
        service = new ApplicationService(applicationRepository, projectService, projectRepository, userNameClient,
                conversationService, notificationService, membershipClient);

        project = new Project();
        project.setId(4L);
        project.setTitle("Application mobile de livraison");
        project.setClientId(6L);
        project.setStatus(ProjectStatus.OPEN);
        when(projectService.getProjectById(4L)).thenReturn(project);
        when(projectRepository.findAllById(any())).thenReturn(List.of(project));
        when(applicationRepository.save(any(Application.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    /** What a freelancer sends; id, freelancerId and status are set on purpose to check they are ignored. */
    private static Application incoming() {
        Application a = new Application();
        a.setId(123L);
        a.setProjectId(4L);
        a.setFreelancerId(999L);
        a.setStatus("ACCEPTED");
        a.setCoverLetter("Je connais bien Flutter.");
        a.setProposedBudget(2600.0);
        return a;
    }

    @Test
    void applicationToAnOpenProjectIsSavedAsPendingForTheCurrentFreelancer() {
        Application saved = service.applyToProject(incoming(), FREELANCER_ID);

        assertThat(saved.getId()).isNull();
        assertThat(saved.getFreelancerId()).isEqualTo(FREELANCER_ID);
        assertThat(saved.getStatus()).isEqualTo("PENDING");
        assertThat(saved.getProjectTitle()).isEqualTo("Application mobile de livraison");
        assertThat(saved.getFreelancerName()).isEqualTo("Karim Freelance");
        // The conversation with the company opens with the application
        org.mockito.Mockito.verify(conversationService).openFor(saved, project);
    }

    @ParameterizedTest
    @EnumSource(value = ProjectStatus.class, names = "OPEN", mode = EnumSource.Mode.EXCLUDE)
    void projectMustBeOpen(ProjectStatus status) {
        project.setStatus(status);
        Throwable e = catchThrowable(() -> service.applyToProject(incoming(), FREELANCER_ID));
        assertThat(e).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) e).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        verify(applicationRepository, never()).save(any());
    }

    @Test
    void secondApplicationToTheSameProjectIsAConflict() {
        when(applicationRepository.existsByProjectIdAndFreelancerId(4L, FREELANCER_ID)).thenReturn(true);
        Throwable e = catchThrowable(() -> service.applyToProject(incoming(), FREELANCER_ID));
        assertThat(e).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) e).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        verify(applicationRepository, never()).save(any());
    }

    @Test
    void aFreelancerWhoIsNotAMemberCannotApply() {
        when(membershipClient.isMember(FREELANCER_ID)).thenReturn(false);
        Throwable e = catchThrowable(() -> service.applyToProject(incoming(), FREELANCER_ID));
        assertThat(e).isInstanceOf(ApiException.class);
        assertThat(((ApiException) e).getCode()).isEqualTo(ErrorCode.MEMBERSHIP_REQUIRED);
        assertThat(((ApiException) e).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        verify(applicationRepository, never()).save(any());
    }

    @Test
    void whenTheMembershipCannotBeCheckedTheApplicationIsRefused() {
        when(membershipClient.isMember(FREELANCER_ID)).thenThrow(new ApiException(ErrorCode.MEMBERSHIP_CHECK_UNAVAILABLE));
        Throwable e = catchThrowable(() -> service.applyToProject(incoming(), FREELANCER_ID));
        assertThat(((ApiException) e).getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        verify(applicationRepository, never()).save(any());
    }

    @Test
    void unknownStatusIsRejected() {
        Throwable e = catchThrowable(() -> service.updateApplicationStatus(1L, "HIRED", 6L, false));
        assertThat(e).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) e).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }
}
