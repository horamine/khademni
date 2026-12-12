package com.example.userservice.selection.controller;

import com.example.userservice.selection.dto.PromotionRequest;
import com.example.userservice.selection.dto.PromotionView;
import com.example.userservice.selection.service.PromotionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Sélection — promotions", description = "Promotions (Djerba, Carthage, Tabarka...) : dates d'ouverture et "
        + "de clôture, places par métier. Une seule promotion ouverte à la fois : les périodes ne se chevauchent pas.")
@RestController
@RequestMapping("/api/selection/promotions")
@RequiredArgsConstructor
public class PromotionController {

    private final PromotionService promotionService;

    @Operation(summary = "Toutes les promotions (public)", description = "De la plus récente à la plus ancienne.")
    @GetMapping
    public List<PromotionView> list() {
        return promotionService.list();
    }

    @Operation(summary = "Promotion ouverte aujourd'hui (public)", description = "404 NO_OPEN_PROMOTION s'il n'y en a pas.")
    @GetMapping("/current")
    public PromotionView current() {
        return promotionService.view(promotionService.current());
    }

    @Operation(summary = "Une promotion (public)")
    @GetMapping("/{id}")
    public PromotionView get(@PathVariable Long id) {
        return promotionService.view(promotionService.get(id));
    }

    @Operation(summary = "Créer une promotion (admin)",
            description = "places : identifiant du métier -> nombre de places, par exemple {\"1\": 10, \"2\": 8}.")
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PromotionView> create(@Valid @RequestBody PromotionRequest request) {
        return ResponseEntity.ok(promotionService.view(promotionService.create(request)));
    }

    @Operation(summary = "Modifier une promotion (admin)")
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public PromotionView update(@PathVariable Long id, @Valid @RequestBody PromotionRequest request) {
        return promotionService.view(promotionService.update(id, request));
    }
}
