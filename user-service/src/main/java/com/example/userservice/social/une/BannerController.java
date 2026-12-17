package com.example.userservice.social.une;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "À la une", description = "Les bannières de l'accueil, choisies par l'admin")
public class BannerController {

    private final BannerService bannerService;

    @Operation(summary = "Bannières de l'accueil", description = "Les bannières actives, dans l'ordre choisi par l'admin.")
    @GetMapping("/api/feed/une")
    public List<BannerView> shown() {
        return bannerService.shown();
    }

    @Operation(summary = "Toutes les bannières (admin)")
    @GetMapping("/api/admin/une")
    @PreAuthorize("hasRole('ADMIN')")
    public List<BannerView> all() {
        return bannerService.all();
    }

    @Operation(summary = "Écrire une bannière (admin)", description = "5 bannières actives au plus.")
    @PostMapping("/api/admin/une")
    @PreAuthorize("hasRole('ADMIN')")
    public BannerView create(@Valid @RequestBody BannerRequest request) {
        return bannerService.create(request);
    }

    @Operation(summary = "Modifier, montrer ou cacher une bannière (admin)")
    @PutMapping("/api/admin/une/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public BannerView update(@PathVariable Long id, @Valid @RequestBody BannerRequest request) {
        return bannerService.update(id, request);
    }

    @Operation(summary = "Supprimer une bannière (admin)")
    @DeleteMapping("/api/admin/une/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        bannerService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
