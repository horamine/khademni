package com.freelance.projectservice.controller;

import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.security.CurrentUser;
import com.freelance.projectservice.service.ProjectService;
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
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {

    private final ProjectService projectService;

    @PostMapping
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<Project> createProject(@Valid @RequestBody Project project, Authentication authentication) {
        return ResponseEntity.ok(projectService.createProject(project, CurrentUser.email(authentication)));
    }

    @GetMapping
    public ResponseEntity<List<Project>> getAllProjects() {
        return ResponseEntity.ok(projectService.getAllProjects());
    }

    @GetMapping("/open")
    public ResponseEntity<List<Project>> getOpenProjects() {
        return ResponseEntity.ok(projectService.getOpenProjects());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Project> getProjectById(@PathVariable Long id) {
        return ResponseEntity.ok(projectService.getProjectById(id));
    }

    @GetMapping("/my")
    public ResponseEntity<List<Project>> getMyProjects(Authentication authentication) {
        return ResponseEntity.ok(projectService.getProjectsByClientEmail(CurrentUser.email(authentication)));
    }

    @GetMapping("/client/{clientEmail}")
    public ResponseEntity<List<Project>> getProjectsByClient(@PathVariable String clientEmail) {
        return ResponseEntity.ok(projectService.getProjectsByClientEmail(clientEmail));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('CLIENT') or hasRole('ADMIN')")
    public ResponseEntity<Project> updateProject(@PathVariable Long id,
                                                 @Valid @RequestBody Project project,
                                                 Authentication authentication) {
        return ResponseEntity.ok(projectService.updateProject(id, project,
                CurrentUser.email(authentication), CurrentUser.isAdmin(authentication)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('CLIENT') or hasRole('ADMIN')")
    public ResponseEntity<Void> deleteProject(@PathVariable Long id, Authentication authentication) {
        projectService.deleteProject(id, CurrentUser.email(authentication), CurrentUser.isAdmin(authentication));
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('CLIENT') or hasRole('ADMIN')")
    public ResponseEntity<Project> updateProjectStatus(@PathVariable Long id,
                                                       @RequestBody Map<String, String> body,
                                                       Authentication authentication) {
        String status = body.get("status");
        if (status == null || status.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le statut est obligatoire.");
        }
        try {
            return ResponseEntity.ok(projectService.updateProjectStatus(id, status,
                    CurrentUser.email(authentication), CurrentUser.isAdmin(authentication)));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Statut invalide. Valeurs possibles : OPEN, IN_PROGRESS, COMPLETED, CANCELLED, CLOSED.");
        }
    }
}
