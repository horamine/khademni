package com.freelance.projectservice.service;

import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.ContractStatus;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ContractRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ContractRepository contractRepository;

    public Project createProject(Project project, String clientEmail) {
        project.setId(null);
        project.setStatus(ProjectStatus.OPEN);
        project.setClientId(clientEmail);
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
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Projet introuvable."));
    }

    public List<Project> getProjectsByClientEmail(String clientEmail) {
        return projectRepository.findByClientId(clientEmail);
    }

    public Project updateProject(Long id, Project updated, String email, boolean admin) {
        Project existing = getProjectById(id);
        checkOwner(existing, email, admin);
        existing.setTitle(updated.getTitle());
        existing.setDescription(updated.getDescription());
        existing.setRequiredSkills(updated.getRequiredSkills());
        existing.setBudget(updated.getBudget());
        return projectRepository.save(existing);
    }

    public void deleteProject(Long id, String email, boolean admin) {
        Project existing = getProjectById(id);
        checkOwner(existing, email, admin);
        projectRepository.delete(existing);
    }

    @Transactional
    public Project updateProjectStatus(Long id, String status, String email, boolean admin) {
        Project project = getProjectById(id);
        checkOwner(project, email, admin);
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

    /** Only the client who created the project (or an admin) can change it. */
    public void checkOwner(Project project, String email, boolean admin) {
        if (admin) {
            return;
        }
        if (project.getClientId() == null || !project.getClientId().equalsIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ce projet ne vous appartient pas.");
        }
    }
}
