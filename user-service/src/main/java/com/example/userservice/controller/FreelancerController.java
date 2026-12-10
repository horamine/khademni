package com.example.userservice.controller;

import com.example.userservice.dto.FreelancerProfileRequest;
import com.example.userservice.dto.ProfileCompletion;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.service.FreelancerService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import com.example.userservice.security.OwnershipGuard;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/freelancers")
@RequiredArgsConstructor
public class FreelancerController {

    private final FreelancerService freelancerService;
    private final OwnershipGuard ownershipGuard;

    @GetMapping
    public ResponseEntity<List<Freelancer>> getAllFreelancers() {
        return ResponseEntity.ok(freelancerService.getAllFreelancers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Freelancer> getFreelancerById(@PathVariable Long id) {
        return ResponseEntity.ok(freelancerService.getFreelancerById(id));
    }

    /** Only the owner of the profile (or an admin) can change it. */
    @PutMapping("/{id}")
    public ResponseEntity<Freelancer> updateFreelancer(@PathVariable Long id,
                                                       @Valid @RequestBody FreelancerProfileRequest request,
                                                       Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        return ResponseEntity.ok(freelancerService.updateFreelancer(id, request));
    }

    @GetMapping("/{id}/profile-complete")
    public ResponseEntity<Boolean> isProfileComplete(@PathVariable Long id) {
        return ResponseEntity.ok(freelancerService.isProfileComplete(id));
    }

    @GetMapping("/{id}/completion")
    public ResponseEntity<ProfileCompletion> getCompletion(@PathVariable Long id) {
        return ResponseEntity.ok(freelancerService.getCompletion(id));
    }
}
