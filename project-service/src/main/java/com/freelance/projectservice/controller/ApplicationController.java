package com.freelance.projectservice.controller;

import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.security.CurrentUser;
import com.freelance.projectservice.service.ApplicationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
@RequiredArgsConstructor
public class ApplicationController {

    private final ApplicationService applicationService;

    @PostMapping
    @PreAuthorize("hasRole('FREELANCER')")
    public ResponseEntity<Application> applyToProject(@Valid @RequestBody Application application,
                                                      Authentication authentication) {
        return ResponseEntity.ok(applicationService.applyToProject(application, CurrentUser.id(authentication)));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<Application>> getApplicationsByProject(@PathVariable Long projectId,
                                                                      Authentication authentication) {
        return ResponseEntity.ok(applicationService.getApplicationsByProject(projectId,
                CurrentUser.email(authentication), CurrentUser.isAdmin(authentication)));
    }

    @GetMapping("/freelancer/{freelancerId}")
    public ResponseEntity<List<Application>> getApplicationsByFreelancer(@PathVariable Long freelancerId,
                                                                         Authentication authentication) {
        if (!CurrentUser.isAdmin(authentication) && !freelancerId.equals(CurrentUser.id(authentication))) {
            throw CurrentUser.forbidden("Vous ne pouvez voir que vos propres candidatures.");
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
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le statut est obligatoire.");
        }
        return ResponseEntity.ok(applicationService.updateApplicationStatus(id, status,
                CurrentUser.email(authentication), CurrentUser.isAdmin(authentication)));
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Application>> getAllApplications() {
        return ResponseEntity.ok(applicationService.getAllApplications());
    }
}
