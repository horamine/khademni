package com.example.userservice.controller;

import com.example.userservice.dto.RealisationRequest;
import com.example.userservice.entity.Realisation;
import com.example.userservice.security.OwnershipGuard;
import com.example.userservice.service.FreelancerService;
import com.example.userservice.service.RealisationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Realisations of a freelancer: everyone reads them (without an account, once the portfolio
 * is public), only the owner (or an admin) changes them.
 */
@RestController
@RequestMapping("/api/freelancers/{freelancerId}/realisations")
@RequiredArgsConstructor
public class RealisationController {

    private final RealisationService realisationService;
    private final FreelancerService freelancerService;
    private final OwnershipGuard ownershipGuard;

    @GetMapping
    public ResponseEntity<List<Realisation>> list(@PathVariable Long freelancerId, Authentication authentication) {
        freelancerService.checkReadable(freelancerId, authentication);
        return ResponseEntity.ok(realisationService.list(freelancerId));
    }

    @PostMapping
    public ResponseEntity<Realisation> create(@PathVariable Long freelancerId,
                                              @Valid @RequestBody RealisationRequest request,
                                              Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(freelancerId, authentication);
        return ResponseEntity.ok(realisationService.create(freelancerId, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Realisation> update(@PathVariable Long freelancerId, @PathVariable Long id,
                                              @Valid @RequestBody RealisationRequest request,
                                              Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(freelancerId, authentication);
        return ResponseEntity.ok(realisationService.update(freelancerId, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long freelancerId, @PathVariable Long id,
                                       Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(freelancerId, authentication);
        realisationService.delete(realisationService.get(freelancerId, id));
        return ResponseEntity.noContent().build();
    }
}
