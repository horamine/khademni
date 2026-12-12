package com.example.userservice.selection.controller;

import com.example.userservice.entity.User;
import com.example.userservice.selection.dto.DecisionRequest;
import com.example.userservice.selection.dto.DossierView;
import com.example.userservice.selection.dto.ExaminersRequest;
import com.example.userservice.selection.dto.ReviewRequest;
import com.example.userservice.selection.service.DecisionService;
import com.example.userservice.selection.service.DossierService;
import com.example.userservice.selection.service.ExaminationService;
import com.example.userservice.selection.service.SelectionUsers;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Sélection — examen et décision", description = "L'admin assigne 2 examinateurs (membres admis du même "
        + "métier, ou admins), jamais le candidat ni son parrain. Chacun donne un avis par critère (ATTEINT ou "
        + "PAS_ENCORE, avec commentaire) et une recommandation. L'admin décide ensuite ADMIS ou PAS_ENCORE.")
@RestController
@RequestMapping("/api/selection")
@RequiredArgsConstructor
public class ExaminationController {

    private final ExaminationService examinationService;
    private final DossierService dossierService;
    private final DecisionService decisionService;
    private final SelectionUsers users;

    @Operation(summary = "Assigner les 2 examinateurs (admin)",
            description = "Le dossier passe de DEPOSE à EN_EXAMEN. Modifiable tant qu'aucun avis n'est envoyé.")
    @PutMapping("/dossiers/{id}/examiners")
    @PreAuthorize("hasRole('ADMIN')")
    public DossierView assign(@PathVariable Long id, @Valid @RequestBody ExaminersRequest request,
                              Authentication authentication) {
        return dossierService.view(examinationService.assign(id, request.examinerIds()), users.current(authentication));
    }

    @Operation(summary = "Examinateurs possibles pour un dossier (admin)")
    @GetMapping("/dossiers/{id}/eligible-examiners")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DossierView.Person> eligible(@PathVariable Long id) {
        return examinationService.eligibleExaminers(id);
    }

    @Operation(summary = "Envoyer son avis (examinateur assigné)",
            description = "Un avis pour chaque critère du standard et une recommandation ; corrigeable jusqu'à la décision.")
    @PutMapping("/dossiers/{id}/review")
    public DossierView review(@PathVariable Long id, @Valid @RequestBody ReviewRequest request,
                              Authentication authentication) {
        User user = users.current(authentication);
        examinationService.review(id, request, user);
        return dossierService.view(dossierService.get(id), user);
    }

    @Operation(summary = "Décider ADMIS ou PAS_ENCORE (admin)", description = "Après les 2 avis (sinon REVIEWS_PENDING). "
            + "ADMIS crée l'adhésion (numéro de membre KH-année-numéro) dans la limite des places du métier "
            + "(sinon PROMOTION_FULL). PAS_ENCORE laisse au freelance les avis par critère et lui permet de "
            + "candidater à la promotion suivante.")
    @PutMapping("/dossiers/{id}/decision")
    @PreAuthorize("hasRole('ADMIN')")
    public DossierView decide(@PathVariable Long id, @Valid @RequestBody DecisionRequest request,
                              Authentication authentication) {
        return dossierService.view(decisionService.decide(id, request.decision(), request.comment()),
                users.current(authentication));
    }

    @Operation(summary = "Dossiers à examiner (examinateur)", description = "Les dossiers qui me sont assignés.")
    @GetMapping("/examinations/mine")
    public List<DossierView> mine(Authentication authentication) {
        return examinationService.mine(users.current(authentication));
    }
}
