package com.freelance.projectservice.service;

import com.freelance.projectservice.dto.ContractDto;
import com.freelance.projectservice.dto.CreateContractRequest;
import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.ContractStatus;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ContractRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ContractServiceTest {

    private static final long CLIENT_ID = 6L;
    private static final long FREELANCER_ID = 7L;

    private ContractRepository contractRepository;
    private ApplicationRepository applicationRepository;
    private ProjectRepository projectRepository;
    private ContractService service;
    private ConversationService conversationService;
    private NotificationService notificationService;

    private Application application;
    private Project project;

    @BeforeEach
    void setUp() {
        contractRepository = mock(ContractRepository.class);
        applicationRepository = mock(ApplicationRepository.class);
        projectRepository = mock(ProjectRepository.class);
        UserNameClient userNameClient = mock(UserNameClient.class);
        when(userNameClient.namesOf(anyCollection())).thenReturn(Map.of());
        conversationService = mock(ConversationService.class);
        notificationService = mock(NotificationService.class);
        service = new ContractService(contractRepository, applicationRepository, projectRepository, userNameClient,
                conversationService, notificationService);

        project = new Project();
        project.setId(4L);
        project.setTitle("Application mobile de livraison");
        project.setClientId(CLIENT_ID);
        project.setBudget(3000.0);
        project.setStatus(ProjectStatus.OPEN);

        application = new Application();
        application.setId(10L);
        application.setProjectId(4L);
        application.setFreelancerId(FREELANCER_ID);
        application.setProposedBudget(2600.0);
        application.setStatus("ACCEPTED");

        when(applicationRepository.findById(10L)).thenReturn(Optional.of(application));
        when(projectRepository.findById(4L)).thenReturn(Optional.of(project));
        when(projectRepository.findAllById(any())).thenReturn(List.of(project));
        when(contractRepository.findByApplicationId(10L)).thenReturn(Optional.empty());
        when(contractRepository.save(any(Contract.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private static CreateContractRequest request(LocalDate start, LocalDate end, Double payment) {
        CreateContractRequest req = new CreateContractRequest();
        req.setApplicationId(10L);
        req.setStartDate(start);
        req.setEndDate(end);
        req.setPayment(payment);
        return req;
    }

    private static void assertStatus(Throwable e, HttpStatus status) {
        assertThat(e).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) e).getStatusCode()).isEqualTo(status);
    }

    /** The stable code the frontend translates, and the status that goes with it. */
    private static void assertCode(Throwable e, ErrorCode code) {
        assertThat(e).isInstanceOfSatisfying(ApiException.class, api -> {
            assertThat(api.getCode()).isEqualTo(code);
            assertThat(api.getStatusCode()).isEqualTo(code.status());
        });
    }

    @Test
    void createsPendingContractAndMovesProjectInProgress() {
        ContractDto dto = service.createContract(
                request(LocalDate.of(2026, 12, 15), LocalDate.of(2027, 1, 31), null), CLIENT_ID);

        assertThat(dto.getStatus()).isEqualTo(ContractStatus.PENDING);
        assertThat(dto.getClientId()).isEqualTo(CLIENT_ID);
        assertThat(dto.getFreelancerId()).isEqualTo(FREELANCER_ID);
        assertThat(dto.getStartDate()).isEqualTo(LocalDate.of(2026, 12, 15));
        assertThat(dto.getEndDate()).isEqualTo(LocalDate.of(2027, 1, 31));
        assertThat(dto.getProjectTitle()).isEqualTo("Application mobile de livraison");
        assertThat(project.getStatus()).isEqualTo(ProjectStatus.IN_PROGRESS);
        // The contract joins the conversation of its application
        verify(conversationService).linkContract(any(Contract.class));
    }

    @Test
    void paymentDefaultsToProposedBudgetThenProjectBudget() {
        assertThat(service.createContract(request(null, null, null), CLIENT_ID).getPayment()).isEqualTo(2600.0);

        application.setProposedBudget(null);
        assertThat(service.createContract(request(null, null, null), CLIENT_ID).getPayment()).isEqualTo(3000.0);

        assertThat(service.createContract(request(null, null, 1800.0), CLIENT_ID).getPayment()).isEqualTo(1800.0);
    }

    @Test
    void endDateBeforeStartDateIsRejected() {
        Throwable e = catchThrowable(() -> service.createContract(
                request(LocalDate.of(2027, 1, 31), LocalDate.of(2026, 12, 15), null), CLIENT_ID));
        assertStatus(e, HttpStatus.BAD_REQUEST);
        assertCode(e, ErrorCode.CONTRACT_DATES_INVALID);
        verify(contractRepository, never()).save(any());
    }

    @Test
    void sameStartAndEndDateIsAccepted() {
        LocalDate day = LocalDate.of(2026, 12, 15);
        assertThat(service.createContract(request(day, day, null), CLIENT_ID).getEndDate()).isEqualTo(day);
    }

    @Test
    void onlyTheProjectOwnerCanCreateTheContract() {
        Throwable e = catchThrowable(
                () -> service.createContract(request(null, null, null), 99L));
        assertStatus(e, HttpStatus.FORBIDDEN);
        assertCode(e, ErrorCode.PROJECT_NOT_OWNED);

        project.setClientId(null);
        e = catchThrowable(
                () -> service.createContract(request(null, null, null), CLIENT_ID));
        assertStatus(e, HttpStatus.FORBIDDEN);
        verify(contractRepository, never()).save(any());
    }

    @Test
    void secondContractForTheSameApplicationIsAConflict() {
        when(contractRepository.findByApplicationId(10L)).thenReturn(Optional.of(new Contract()));
        Throwable e = catchThrowable(
                () -> service.createContract(request(null, null, null), CLIENT_ID));
        assertStatus(e, HttpStatus.CONFLICT);
        assertCode(e, ErrorCode.CONTRACT_ALREADY_EXISTS);
        verify(contractRepository, never()).save(any());
    }

    @Test
    void applicationMustBeAccepted() {
        application.setStatus("PENDING");
        Throwable e = catchThrowable(
                () -> service.createContract(request(null, null, null), CLIENT_ID));
        assertStatus(e, HttpStatus.BAD_REQUEST);
        assertCode(e, ErrorCode.APPLICATION_NOT_ACCEPTED);
    }

    @Test
    void unknownApplicationIsNotFound() {
        CreateContractRequest req = request(null, null, null);
        req.setApplicationId(404L);
        when(applicationRepository.findById(404L)).thenReturn(Optional.empty());
        assertStatus(catchThrowable(() -> service.createContract(req, CLIENT_ID)),
                HttpStatus.NOT_FOUND);
    }

    @Test
    void onlyTheFreelancerCanAcceptAPendingContract() {
        Contract contract = new Contract();
        contract.setId(5L);
        contract.setProjectId(4L);
        contract.setClientId(CLIENT_ID);
        contract.setFreelancerId(FREELANCER_ID);
        contract.setStatus(ContractStatus.PENDING);
        when(contractRepository.findById(5L)).thenReturn(Optional.of(contract));

        assertStatus(catchThrowable(() -> service.acceptContract(5L, CLIENT_ID)),
                HttpStatus.FORBIDDEN);
        assertThat(service.acceptContract(5L, FREELANCER_ID).getStatus()).isEqualTo(ContractStatus.ACTIVE);
        assertStatus(catchThrowable(() -> service.acceptContract(5L, FREELANCER_ID)),
                HttpStatus.BAD_REQUEST);
    }

    @Test
    void completingAContractCompletesTheProject() {
        Contract contract = new Contract();
        contract.setId(5L);
        contract.setProjectId(4L);
        contract.setClientId(CLIENT_ID);
        contract.setFreelancerId(FREELANCER_ID);
        contract.setStatus(ContractStatus.ACTIVE);
        when(contractRepository.findById(5L)).thenReturn(Optional.of(contract));

        assertThat(service.completeContract(5L, CLIENT_ID).getStatus()).isEqualTo(ContractStatus.COMPLETED);
        assertThat(project.getStatus()).isEqualTo(ProjectStatus.COMPLETED);
    }
}
