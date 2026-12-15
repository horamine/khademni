package com.example.userservice.escale.controller;

import com.example.userservice.escale.dto.NewsRequest;
import com.example.userservice.escale.dto.NewsView;
import com.example.userservice.escale.service.PortNewsService;
import com.example.userservice.selection.service.SelectionUsers;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Escales — nouvelles du port", description = "Ouverture d'une promotion, nouveau métier, partenaire, "
        + "et « Arrivés au port » : les portraits des nouveaux admis d'une promotion. Publiées par l'admin dans le fil.")
@RestController
@RequestMapping("/api/escales/news")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class PortNewsController {

    private final PortNewsService newsService;
    private final SelectionUsers users;

    @Operation(summary = "Toutes les nouvelles (admin)")
    @GetMapping
    public List<NewsView> all() {
        return newsService.all();
    }

    @Operation(summary = "Publier une nouvelle du port (admin)",
            description = "kind : PROMOTION, METIER, PARTENAIRE ou ARRIVEES (avec promotionId, sans titre obligatoire).")
    @PostMapping
    public NewsView create(@Valid @RequestBody NewsRequest request, Authentication authentication) {
        return newsService.view(newsService.create(users.current(authentication), request));
    }

    @Operation(summary = "Retirer une nouvelle (admin)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        newsService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
