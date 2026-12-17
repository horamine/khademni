package com.example.userservice.social.controller;

import com.example.userservice.social.dto.OfferRequest;
import com.example.userservice.social.dto.OfferView;
import com.example.userservice.social.service.OfferService;
import com.example.userservice.social.service.SocialPeople;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "Offres des membres", description = "Services proposés par les membres admis (« Je … », à partir de X DT). "
        + "Lecture publique ; seuls les membres publient une offre (5 au plus).")
@RestController
@RequestMapping("/api/offers")
@RequiredArgsConstructor
public class OfferController {

    private final OfferService offerService;
    private final SocialPeople people;

    @Operation(summary = "Offres (public)", description = "trade = code du métier ; q = mots du titre ou du métier.")
    @GetMapping
    public List<OfferView> list(@RequestParam(required = false) String trade, @RequestParam(required = false) String q,
                                @RequestParam(required = false) Integer size, Authentication authentication) {
        return offerService.list(trade, q, size, people.reader(authentication));
    }

    @Operation(summary = "Mes offres")
    @GetMapping("/mine")
    public List<OfferView> mine(Authentication authentication) {
        return offerService.mine(people.current(authentication));
    }

    @Operation(summary = "Offres que j'ai enregistrées", description = "La dernière enregistrée en premier.")
    @GetMapping("/saved")
    public List<OfferView> saved(Authentication authentication) {
        return offerService.saved(people.current(authentication));
    }

    @Operation(summary = "Enregistrer une offre (le cœur)")
    @PutMapping("/{id}/save")
    public Map<String, Boolean> save(@PathVariable Long id, Authentication authentication) {
        return Map.of("saved", offerService.save(id, people.current(authentication)));
    }

    @Operation(summary = "Ne plus garder une offre")
    @DeleteMapping("/{id}/save")
    public Map<String, Boolean> unsave(@PathVariable Long id, Authentication authentication) {
        return Map.of("saved", offerService.unsave(id, people.current(authentication)));
    }

    @Operation(summary = "Proposer une offre (membres admis)")
    @PostMapping
    public OfferView create(@Valid @RequestBody OfferRequest request, Authentication authentication) {
        return offerService.create(request, people.current(authentication));
    }

    @Operation(summary = "Retirer une offre (son auteur ou un admin)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication authentication) {
        offerService.delete(id, people.current(authentication));
        return ResponseEntity.noContent().build();
    }
}
