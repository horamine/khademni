package com.freelance.projectservice.controller;

import com.freelance.projectservice.dto.InvitationDto;
import com.freelance.projectservice.dto.InvitationRequest;
import com.freelance.projectservice.security.CurrentUser;
import com.freelance.projectservice.service.InvitationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Invitations to a mission: the company invites, the freelancer accepts or declines. */
@RestController
@RequestMapping("/api/invitations")
@RequiredArgsConstructor
public class InvitationController {

    private final InvitationService invitationService;

    @PostMapping
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<InvitationDto> invite(@Valid @RequestBody InvitationRequest request, Authentication authentication) {
        return ResponseEntity.ok(invitationService.invite(request, CurrentUser.id(authentication)));
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('FREELANCER')")
    public ResponseEntity<List<InvitationDto>> mine(Authentication authentication) {
        return ResponseEntity.ok(invitationService.received(CurrentUser.id(authentication)));
    }

    /** The invitations the current company sent to a freelancer, or all of them without freelancerId. */
    @GetMapping("/sent")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<List<InvitationDto>> sent(@RequestParam(required = false) Long freelancerId, Authentication authentication) {
        return ResponseEntity.ok(invitationService.sentTo(CurrentUser.id(authentication), freelancerId));
    }

    @PutMapping("/{id}/accept")
    @PreAuthorize("hasRole('FREELANCER')")
    public ResponseEntity<InvitationDto> accept(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(invitationService.accept(id, CurrentUser.id(authentication)));
    }

    @PutMapping("/{id}/decline")
    @PreAuthorize("hasRole('FREELANCER')")
    public ResponseEntity<InvitationDto> decline(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(invitationService.decline(id, CurrentUser.id(authentication)));
    }
}
