package com.example.userservice.selection.controller;

import com.example.userservice.security.OwnershipGuard;
import com.example.userservice.selection.dto.TradeRequest;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.service.TradeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Sélection — métiers", description = "Métiers de la sélection, en français et en arabe. Lecture publique, gestion par l'admin.")
@RestController
@RequestMapping("/api/selection/trades")
@RequiredArgsConstructor
public class TradeController {

    private final TradeService tradeService;

    @Operation(summary = "Liste des métiers",
            description = "Public : métiers actifs. Un admin connecté reçoit aussi les métiers désactivés.")
    @GetMapping
    public List<Trade> list(Authentication authentication) {
        return tradeService.list(OwnershipGuard.isAdmin(authentication));
    }

    @Operation(summary = "Un métier (public)")
    @GetMapping("/{id}")
    public Trade get(@PathVariable Long id) {
        return tradeService.get(id);
    }

    @Operation(summary = "Créer un métier (admin)")
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Trade> create(@Valid @RequestBody TradeRequest request) {
        return ResponseEntity.ok(tradeService.create(request));
    }

    @Operation(summary = "Modifier ou désactiver un métier (admin)")
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Trade update(@PathVariable Long id, @Valid @RequestBody TradeRequest request) {
        return tradeService.update(id, request);
    }
}
