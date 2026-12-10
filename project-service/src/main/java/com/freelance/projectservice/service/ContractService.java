package com.freelance.projectservice.service;

import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.dto.ContractDto;
import com.freelance.projectservice.dto.CreateContractRequest;
import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.ContractStatus;
import com.freelance.projectservice.entity.NotificationType;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ContractRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ContractService {

    private final ContractRepository contractRepository;
    private final ApplicationRepository applicationRepository;
    private final ProjectRepository projectRepository;
    private final UserNameClient userNameClient;
    private final ConversationService conversationService;
    private final NotificationService notificationService;

    public ContractDto createContract(CreateContractRequest req, Long clientId) {
        Application application = applicationRepository.findById(req.getApplicationId())
                .orElseThrow(() -> new ApiException(ErrorCode.APPLICATION_NOT_FOUND));

        if (!"ACCEPTED".equals(application.getStatus())) {
            throw new ApiException(ErrorCode.APPLICATION_NOT_ACCEPTED);
        }

        Project project = projectRepository.findById(application.getProjectId())
                .orElseThrow(() -> new ApiException(ErrorCode.PROJECT_NOT_FOUND));

        // Only the client who owns the project can create the contract
        if (project.getClientId() == null || !project.getClientId().equals(clientId)) {
            throw new ApiException(ErrorCode.PROJECT_NOT_OWNED);
        }
        if (contractRepository.findByApplicationId(req.getApplicationId()).isPresent()) {
            throw new ApiException(ErrorCode.CONTRACT_ALREADY_EXISTS);
        }
        if (req.getStartDate() != null && req.getEndDate() != null && req.getEndDate().isBefore(req.getStartDate())) {
            throw new ApiException(ErrorCode.CONTRACT_DATES_INVALID);
        }

        Contract contract = new Contract();
        contract.setApplicationId(req.getApplicationId());
        contract.setProjectId(application.getProjectId());
        contract.setClientId(clientId);
        contract.setFreelancerId(application.getFreelancerId());
        contract.setStartDate(req.getStartDate());
        contract.setEndDate(req.getEndDate());
        // Without an explicit amount: what the freelancer proposed, then the project budget
        Double payment = req.getPayment();
        if (payment == null) {
            payment = application.getProposedBudget() != null ? application.getProposedBudget() : project.getBudget();
        }
        contract.setPayment(payment);
        contract.setStatus(ContractStatus.PENDING);

        // Set project to IN_PROGRESS if currently OPEN
        if (project.getStatus() == ProjectStatus.OPEN) {
            project.setStatus(ProjectStatus.IN_PROGRESS);
            projectRepository.save(project);
        }

        Contract saved = contractRepository.save(contract);
        conversationService.linkContract(saved);
        ContractDto dto = toDto(saved);
        notificationService.notify(dto.getFreelancerId(), NotificationType.CONTRACT_PROPOSED,
                "/freelancer/contracts", dto.getProjectTitle(), dto.getClientName());
        return dto;
    }

    public ContractDto acceptContract(Long id, Long freelancerId) {
        Contract contract = getContractEntityById(id);
        if (!contract.getFreelancerId().equals(freelancerId)) {
            throw new ApiException(ErrorCode.CONTRACT_NOT_YOURS);
        }
        if (contract.getStatus() != ContractStatus.PENDING) {
            throw new ApiException(ErrorCode.CONTRACT_NOT_PENDING);
        }
        contract.setStatus(ContractStatus.ACTIVE);
        contract.setUpdatedAt(LocalDateTime.now());
        ContractDto accepted = toDto(contractRepository.save(contract));
        notificationService.notify(accepted.getClientId(), NotificationType.CONTRACT_ACCEPTED,
                "/client/contracts", accepted.getProjectTitle(), accepted.getFreelancerName());
        return accepted;
    }

    public ContractDto rejectContract(Long id, Long freelancerId) {
        Contract contract = getContractEntityById(id);
        if (!contract.getFreelancerId().equals(freelancerId)) {
            throw new ApiException(ErrorCode.CONTRACT_NOT_YOURS);
        }
        if (contract.getStatus() != ContractStatus.PENDING) {
            throw new ApiException(ErrorCode.CONTRACT_NOT_PENDING);
        }
        contract.setStatus(ContractStatus.REJECTED);
        contract.setUpdatedAt(LocalDateTime.now());
        return toDto(contractRepository.save(contract));
    }

    public ContractDto completeContract(Long id, Long clientId) {
        Contract contract = getContractEntityById(id);
        if (!contract.getClientId().equals(clientId)) {
            throw new ApiException(ErrorCode.CONTRACT_NOT_YOURS);
        }
        if (contract.getStatus() != ContractStatus.ACTIVE) {
            throw new ApiException(ErrorCode.CONTRACT_NOT_ACTIVE);
        }
        contract.setStatus(ContractStatus.COMPLETED);
        contract.setUpdatedAt(LocalDateTime.now());

        // Set project to COMPLETED
        projectRepository.findById(contract.getProjectId()).ifPresent(project -> {
            project.setStatus(ProjectStatus.COMPLETED);
            projectRepository.save(project);
        });

        ContractDto completed = toDto(contractRepository.save(contract));
        notificationService.notify(completed.getFreelancerId(), NotificationType.CONTRACT_COMPLETED,
                "/freelancer/contracts", completed.getProjectTitle(), completed.getClientName());
        return completed;
    }

    public ContractDto cancelContract(Long id, Long userId) {
        Contract contract = getContractEntityById(id);
        if (!contract.getClientId().equals(userId) && !contract.getFreelancerId().equals(userId)) {
            throw new ApiException(ErrorCode.CONTRACT_NOT_YOURS);
        }
        if (contract.getStatus() != ContractStatus.PENDING && contract.getStatus() != ContractStatus.ACTIVE) {
            throw new ApiException(ErrorCode.CONTRACT_NOT_CANCELLABLE);
        }
        contract.setStatus(ContractStatus.CANCELLED);
        contract.setUpdatedAt(LocalDateTime.now());
        return toDto(contractRepository.save(contract));
    }

    public List<ContractDto> getContractsForClient(Long clientId) {
        return toDtos(contractRepository.findByClientId(clientId));
    }

    public List<ContractDto> getContractsForFreelancer(Long freelancerId) {
        return toDtos(contractRepository.findByFreelancerId(freelancerId));
    }

    public List<ContractDto> getAllContracts() {
        return toDtos(contractRepository.findAll());
    }

    public ContractDto getContract(Long id) {
        Contract contract = getContractEntityById(id);
        return toDto(contract);
    }

    // Legacy methods kept for backward compatibility
    public Contract createContract(Contract contract) {
        return contractRepository.save(contract);
    }

    public List<Contract> getContractsByFreelancer(Long freelancerId) {
        return contractRepository.findByFreelancerId(freelancerId);
    }

    public List<Contract> getContractsByClient(Long clientId) {
        return contractRepository.findByClientId(clientId);
    }

    public Contract getContractById(Long id) {
        return getContractEntityById(id);
    }

    public Contract updateContractStatus(Long id, String status) {
        Contract contract = getContractEntityById(id);
        contract.setStatus(ContractStatus.valueOf(status.toUpperCase()));
        return contractRepository.save(contract);
    }

    private Contract getContractEntityById(Long id) {
        return contractRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.CONTRACT_NOT_FOUND));
    }

    private ContractDto toDto(Contract contract) {
        return toDtos(List.of(contract)).get(0);
    }

    /** Adds the project title and both user names, with one query and one user-service call per list. */
    private List<ContractDto> toDtos(List<Contract> contracts) {
        Map<Long, String> titles = new HashMap<>();
        projectRepository.findAllById(contracts.stream().map(Contract::getProjectId)
                        .filter(Objects::nonNull).collect(Collectors.toSet()))
                .forEach(p -> titles.put(p.getId(), p.getTitle()));

        Set<Long> userIds = new HashSet<>();
        contracts.forEach(c -> {
            userIds.add(c.getClientId());
            userIds.add(c.getFreelancerId());
        });
        Map<Long, String> names = userNameClient.namesOf(userIds);

        return contracts.stream()
                .map(c -> toDto(c, titles.get(c.getProjectId()),
                        names.get(c.getClientId()), names.get(c.getFreelancerId())))
                .collect(Collectors.toList());
    }

    private ContractDto toDto(Contract c, String projectTitle, String clientName, String freelancerName) {
        ContractDto dto = new ContractDto();
        dto.setId(c.getId());
        dto.setProjectId(c.getProjectId());
        dto.setApplicationId(c.getApplicationId());
        dto.setClientId(c.getClientId());
        dto.setFreelancerId(c.getFreelancerId());
        dto.setStartDate(c.getStartDate());
        dto.setEndDate(c.getEndDate());
        dto.setStatus(c.getStatus());
        dto.setPayment(c.getPayment());
        dto.setCreatedAt(c.getCreatedAt());
        dto.setUpdatedAt(c.getUpdatedAt());
        dto.setProjectTitle(projectTitle);
        dto.setClientName(clientName);
        dto.setFreelancerName(freelancerName);
        return dto;
    }
}
