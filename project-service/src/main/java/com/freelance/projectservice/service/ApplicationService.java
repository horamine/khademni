package com.freelance.projectservice.service;

import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ApplicationService {

    private static final Set<String> ALLOWED_STATUSES = Set.of("PENDING", "ACCEPTED", "REJECTED");

    private final ApplicationRepository applicationRepository;
    private final ProjectService projectService;
    private final ProjectRepository projectRepository;
    private final UserNameClient userNameClient;

    /** The freelancer id always comes from the JWT, never from the request body. */
    public Application applyToProject(Application application, Long freelancerId) {
        Project project = projectService.getProjectById(application.getProjectId());
        if (project.getStatus() != ProjectStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ce projet n'accepte plus de candidatures.");
        }
        if (applicationRepository.existsByProjectIdAndFreelancerId(project.getId(), freelancerId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Vous avez déjà postulé à ce projet.");
        }
        application.setId(null);
        application.setFreelancerId(freelancerId);
        application.setStatus("PENDING");
        return withNames(applicationRepository.save(application));
    }

    /** Only the owner of the project (or an admin) can see its applications. */
    public List<Application> getApplicationsByProject(Long projectId, Long userId, boolean admin) {
        projectService.checkOwner(projectService.getProjectById(projectId), userId, admin);
        return withNames(applicationRepository.findByProjectId(projectId));
    }

    public List<Application> getApplicationsByFreelancer(Long freelancerId) {
        return withNames(applicationRepository.findByFreelancerId(freelancerId));
    }

    /** Only the owner of the project (or an admin) can accept or reject an application. */
    public Application updateApplicationStatus(Long id, String status, Long userId, boolean admin) {
        String newStatus = status.trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(newStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Statut invalide. Valeurs possibles : PENDING, ACCEPTED, REJECTED.");
        }
        Application application = getApplicationById(id);
        projectService.checkOwner(projectService.getProjectById(application.getProjectId()), userId, admin);
        application.setStatus(newStatus);
        return withNames(applicationRepository.save(application));
    }

    public Application getApplicationById(Long id) {
        return applicationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Candidature introuvable."));
    }

    public List<Application> getAllApplications() {
        return withNames(applicationRepository.findAll());
    }

    private Application withNames(Application application) {
        withNames(List.of(application));
        return application;
    }

    /** Fills projectTitle and freelancerName (not stored) with one query and one user-service call per list. */
    private List<Application> withNames(List<Application> applications) {
        Map<Long, String> titles = new HashMap<>();
        projectRepository.findAllById(applications.stream().map(Application::getProjectId)
                        .filter(Objects::nonNull).collect(Collectors.toSet()))
                .forEach(p -> titles.put(p.getId(), p.getTitle()));
        Map<Long, String> names = userNameClient.namesOf(
                applications.stream().map(Application::getFreelancerId).collect(Collectors.toSet()));
        applications.forEach(a -> {
            a.setProjectTitle(titles.get(a.getProjectId()));
            a.setFreelancerName(names.get(a.getFreelancerId()));
        });
        return applications;
    }
}
