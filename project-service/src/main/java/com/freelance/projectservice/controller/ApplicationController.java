package com.freelance.projectservice.controller;

import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.security.CurrentUser;
import com.freelance.projectservice.service.ApplicationService;
import com.freelance.projectservice.service.MatchScoreService;
import com.freelance.projectservice.service.ProjectService;
import org.springframework.http.HttpHeaders;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
@RequiredArgsConstructor
public class ApplicationController {

    private final ApplicationService applicationService;
    private final ProjectService projectService;
    private final MatchScoreService matchScoreService;

    @PostMapping
    @PreAuthorize("hasRole('FREELANCER')")
    public ResponseEntity<Application> applyToProject(@Valid @RequestBody Application application,
                                                      Authentication authentication) {
        return ResponseEntity.ok(applicationService.applyToProject(application, CurrentUser.id(authentication)));
    }

    /** Applications received for a project, each with its compatibility (0 to 100) and the reasons. */
    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<Application>> getApplicationsByProject(@PathVariable Long projectId,
                                                                      Authentication authentication,
                                                                      @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader) {
        List<Application> applications = applicationService.getApplicationsByProject(projectId,
                CurrentUser.id(authentication), CurrentUser.isAdmin(authentication));
        matchScoreService.attachScores(projectService.getProjectById(projectId), applications, authHeader);
        return ResponseEntity.ok(applications);
    }

    @GetMapping("/freelancer/{freelancerId}")
    public ResponseEntity<List<Application>> getApplicationsByFreelancer(@PathVariable Long freelancerId,
                                                                         Authentication authentication) {
        if (!CurrentUser.isAdmin(authentication) && !freelancerId.equals(CurrentUser.id(authentication))) {
            throw CurrentUser.forbidden(ErrorCode.APPLICATIONS_NOT_YOURS);
        }
        return ResponseEntity.ok(applicationService.getApplicationsByFreelancer(freelancerId));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('CLIENT') or hasRole('ADMIN')")
    public ResponseEntity<Application> updateStatus(@PathVariable Long id,
                                                    @RequestBody Map<String, String> body,
                                                    Authentication authentication) {
        String status = body.get("status");
        if (status == null || status.isBlank()) {
            throw new ApiException(ErrorCode.STATUS_REQUIRED);
        }
        return ResponseEntity.ok(applicationService.updateApplicationStatus(id, status,
                CurrentUser.id(authentication), CurrentUser.isAdmin(authentication)));
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Application>> getAllApplications() {
        return ResponseEntity.ok(applicationService.getAllApplications());
    }
}
