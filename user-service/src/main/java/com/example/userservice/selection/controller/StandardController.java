package com.example.userservice.selection.controller;

import com.example.userservice.selection.dto.CriterionRequest;
import com.example.userservice.selection.dto.StandardView;
import com.example.userservice.selection.entity.Criterion;
import com.example.userservice.selection.service.StandardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Sélection — standard", description = "Critères du standard de chaque métier, avec le type de preuve attendue "
        + "(LINK, FILE, VIDEO, TEXT). Lecture publique, gestion par l'admin.")
@RestController
@RequestMapping("/api/selection/trades/{tradeId}")
@RequiredArgsConstructor
public class StandardController {

    private final StandardService standardService;

    @Operation(summary = "Standard d'un métier (public)", description = "Le métier et ses critères, dans l'ordre.")
    @GetMapping("/standard")
    public StandardView standard(@PathVariable Long tradeId) {
        return standardService.standard(tradeId);
    }

    @Operation(summary = "Ajouter un critère (admin)", description = "Sans position, le critère est placé en dernier.")
    @PostMapping("/criteria")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Criterion> add(@PathVariable Long tradeId, @Valid @RequestBody CriterionRequest request) {
        return ResponseEntity.ok(standardService.add(tradeId, request));
    }

    @Operation(summary = "Modifier un critère (admin)")
    @PutMapping("/criteria/{criterionId}")
    @PreAuthorize("hasRole('ADMIN')")
    public Criterion update(@PathVariable Long tradeId, @PathVariable Long criterionId,
                            @Valid @RequestBody CriterionRequest request) {
        return standardService.update(tradeId, criterionId, request);
    }

    @Operation(summary = "Supprimer un critère (admin)")
    @DeleteMapping("/criteria/{criterionId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long tradeId, @PathVariable Long criterionId) {
        standardService.delete(tradeId, criterionId);
        return ResponseEntity.noContent().build();
    }
}
