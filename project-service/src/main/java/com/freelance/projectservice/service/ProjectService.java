package com.freelance.projectservice.service;

import com.freelance.projectservice.config.TunisTime;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.ContractStatus;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ContractRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ContractRepository contractRepository;

    public Project createProject(Project project, Long clientId) {
        project.setId(null);
        project.setStatus(ProjectStatus.OPEN);
        project.setClientId(clientId);
        checkDeadline(project.getDeadline(), null);
        return projectRepository.save(project);
    }

    public List<Project> getAllProjects() {
        return projectRepository.findAll();
    }

    public List<Project> getOpenProjects() {
        return projectRepository.findByStatus(ProjectStatus.OPEN);
    }

    public Project getProjectById(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.PROJECT_NOT_FOUND));
    }

    public List<Project> getProjectsByClient(Long clientId) {
        return projectRepository.findByClientId(clientId);
    }

    public Project updateProject(Long id, Project updated, Long userId, boolean admin) {
        Project existing = getProjectById(id);
        checkOwner(existing, userId, admin);
        existing.setTitle(updated.getTitle());
        existing.setDescription(updated.getDescription());
        existing.setRequiredSkills(updated.getRequiredSkills());
        existing.setBudget(updated.getBudget());
        checkDeadline(updated.getDeadline(), existing.getDeadline());
        existing.setDeadline(updated.getDeadline());
        existing.setTradeCode(updated.getTradeCode());
        return projectRepository.save(existing);
    }

    public void deleteProject(Long id, Long userId, boolean admin) {
        Project existing = getProjectById(id);
        checkOwner(existing, userId, admin);
        projectRepository.delete(existing);
    }

    @Transactional
    public Project updateProjectStatus(Long id, String status, Long userId, boolean admin) {
        Project project = getProjectById(id);
        checkOwner(project, userId, admin);
        ProjectStatus newStatus = ProjectStatus.valueOf(status.trim().toUpperCase());
        project.setStatus(newStatus);

        // Keep contracts in sync: finishing the project finishes its active contract,
        // which unlocks the rating of the freelancer.
        if (newStatus == ProjectStatus.COMPLETED) {
            for (Contract contract : contractRepository.findByProjectId(id)) {
                if (contract.getStatus() == ContractStatus.ACTIVE) {
                    contract.setStatus(ContractStatus.COMPLETED);
                    contract.setUpdatedAt(LocalDateTime.now());
                    contractRepository.save(contract);
                }
            }
        }
        return projectRepository.save(project);
    }

    /**
     * A new deadline cannot be in the past. An old project can keep a deadline that has passed,
     * so editing its title does not fail.
     */
    static void checkDeadline(LocalDate deadline, LocalDate current) {
        if (deadline != null && !deadline.equals(current) && deadline.isBefore(TunisTime.today())) {
            throw new ApiException(ErrorCode.PROJECT_DEADLINE_PAST);
        }
    }

    /** Only the client who created the project (or an admin) can change it. */
    public void checkOwner(Project project, Long userId, boolean admin) {
        if (admin) {
            return;
        }
        if (project.getClientId() == null || !project.getClientId().equals(userId)) {
            throw new ApiException(ErrorCode.PROJECT_NOT_OWNED);
        }
    }
}
