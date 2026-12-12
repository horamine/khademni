package com.example.userservice.selection.controller;

import com.example.userservice.selection.dto.RedeemRequest;
import com.example.userservice.selection.dto.ReferralCodeView;
import com.example.userservice.selection.dto.SponsorshipView;
import com.example.userservice.selection.service.ReferralService;
import com.example.userservice.selection.service.SelectionUsers;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Sélection — parrainage", description = "Chaque membre admis reçoit 3 codes, utilisables une fois chacun. "
        + "Un code donne au filleul le statut « parrainé », affiché à l'examinateur, sans admission automatique.")
@RestController
@RequestMapping("/api/selection")
@RequiredArgsConstructor
public class ReferralController {

    private final ReferralService referralService;
    private final SelectionUsers users;

    @Operation(summary = "Mes codes de parrainage (membre)", description = "Les 3 codes, utilisés ou non.")
    @GetMapping("/referral-codes/mine")
    public List<ReferralCodeView> mine(Authentication authentication) {
        return referralService.mine(users.current(authentication));
    }

    @Operation(summary = "Utiliser un code de parrainage (freelance non membre)",
            description = "Un code ne sert qu'une fois ; un freelance n'a qu'un parrain.")
    @PostMapping("/referral-codes/redeem")
    public SponsorshipView redeem(@Valid @RequestBody RedeemRequest request, Authentication authentication) {
        return referralService.redeem(request.code(), users.current(authentication));
    }

    @Operation(summary = "Suis-je parrainé ? (freelance)")
    @GetMapping("/sponsorship/mine")
    public SponsorshipView sponsorship(Authentication authentication) {
        return referralService.sponsorship(users.current(authentication));
    }
}
