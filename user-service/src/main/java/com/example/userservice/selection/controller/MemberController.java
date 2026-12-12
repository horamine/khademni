package com.example.userservice.selection.controller;

import com.example.userservice.selection.dto.MembershipView;
import com.example.userservice.selection.service.MembershipService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Sélection — membres", description = "Adhésion publique d'un freelance. Seuls les membres (admis ou "
        + "fondateurs) peuvent postuler aux missions : project-service vérifie ici avant chaque candidature.")
@RestController
@RequestMapping("/api/selection/members")
@RequiredArgsConstructor
public class MemberController {

    private final MembershipService membershipService;

    @Operation(summary = "Adhésion d'un freelance (public)",
            description = "Numéro de membre, date, métier et promotion ; 404 MEMBERSHIP_NOT_FOUND s'il n'est pas membre.")
    @GetMapping("/{userId}")
    public MembershipView get(@PathVariable Long userId) {
        return membershipService.get(userId);
    }
}
