package com.freelance.projectservice.service;

import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.NotificationType;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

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
    private final ConversationService conversationService;
    private final NotificationService notificationService;
    private final MembershipClient membershipClient;

    /**
     * The freelancer id always comes from the JWT, never from the request body.
     * Missions are reserved to members of Khademni (admitted by the selection, or founders).
     */
    public Application applyToProject(Application application, Long freelancerId) {
        Project project = projectService.getProjectById(application.getProjectId());
        if (project.getStatus() != ProjectStatus.OPEN) {
            throw new ApiException(ErrorCode.PROJECT_NOT_OPEN);
        }
        if (!membershipClient.isMember(freelancerId)) {
            throw new ApiException(ErrorCode.MEMBERSHIP_REQUIRED);
        }
        if (applicationRepository.existsByProjectIdAndFreelancerId(project.getId(), freelancerId)) {
            throw new ApiException(ErrorCode.ALREADY_APPLIED);
        }
        application.setId(null);
        application.setFreelancerId(freelancerId);
        application.setStatus("PENDING");
        Application saved = applicationRepository.save(application);
        // The freelancer and the company can talk about the application right away
        conversationService.openFor(saved, project);
        withNames(saved);
        notificationService.notify(project.getClientId(), NotificationType.NEW_APPLICATION,
                "/client/projects/" + project.getId(), project.getTitle(), saved.getFreelancerName());
        return saved;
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
            throw new ApiException(ErrorCode.APPLICATION_STATUS_INVALID);
        }
        Application application = getApplicationById(id);
        projectService.checkOwner(projectService.getProjectById(application.getProjectId()), userId, admin);
        String previousStatus = application.getStatus();
        application.setStatus(newStatus);
        Application saved = withNames(applicationRepository.save(application));
        if (!newStatus.equals(previousStatus) && !"PENDING".equals(newStatus)) {
            notificationService.notify(saved.getFreelancerId(),
                    "ACCEPTED".equals(newStatus) ? NotificationType.APPLICATION_ACCEPTED : NotificationType.APPLICATION_REJECTED,
                    "/freelancer/applications", saved.getProjectTitle(), null);
        }
        return saved;
    }

    public Application getApplicationById(Long id) {
        return applicationRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.APPLICATION_NOT_FOUND));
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
