package com.example.userservice.escale.controller;

import com.example.userservice.escale.dto.EscaleView;
import com.example.userservice.escale.dto.FeedPage;
import com.example.userservice.escale.dto.FlagRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import com.example.userservice.escale.dto.PhareView;
import com.example.userservice.escale.service.EscaleService;
import com.example.userservice.escale.service.PhareService;
import com.example.userservice.selection.service.SelectionUsers;
import com.example.userservice.entity.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;

@Tag(name = "Escales", description = "Le fil de Khademni : récits de mission des membres admis, en trois temps "
        + "(Khademni sur …, La réponse, Ce que j'en garde) avec une image. Aucun compteur public.")
@RestController
@RequestMapping("/api/escales")
@RequiredArgsConstructor
public class EscaleController {

    private final EscaleService escaleService;
    private final PhareService phareService;
    private final SelectionUsers users;

    @Operation(summary = "Le fil (connecté)", description = "Les escales les plus récentes, par 5.")
    @GetMapping("/feed")
    public FeedPage feed(Authentication authentication) {
        return escaleService.feed(users.current(authentication));
    }

    @Operation(summary = "Étape du voyage pour le mot du phare (connecté)",
            description = "RIVAGE (portfolio en cours), PHARE (dossier en examen), ILE (membre), ENTREPRISE ; "
                    + "absente pour un admin.")
    @GetMapping("/phare")
    public PhareView phare(Authentication authentication) {
        return phareService.phare(users.current(authentication));
    }

    @Operation(summary = "Raconter une escale (membre admis)",
            description = "multipart : request, answer, lesson, publicEscale, file (JPG, PNG ou WebP, 2 Mo).")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public EscaleView create(@RequestParam String request, @RequestParam String answer, @RequestParam String lesson,
                             @RequestParam(defaultValue = "true") boolean publicEscale,
                             @RequestParam(value = "file", required = false) MultipartFile file,
                             Authentication authentication) {
        User author = users.current(authentication);
        return escaleService.view(escaleService.create(author, request, answer, lesson, publicEscale, file), author);
    }

    @Operation(summary = "Corriger son escale (auteur ou admin)", description = "file est facultatif.")
    @PutMapping(path = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public EscaleView update(@PathVariable Long id, @RequestParam String request, @RequestParam String answer,
                             @RequestParam String lesson, @RequestParam(defaultValue = "true") boolean publicEscale,
                             @RequestParam(value = "file", required = false) MultipartFile file,
                             Authentication authentication) {
        User user = users.current(authentication);
        return escaleService.view(escaleService.update(user, id, request, answer, lesson, publicEscale, file), user);
    }

    @Operation(summary = "Retirer son escale (auteur ou admin)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication authentication) {
        escaleService.delete(users.current(authentication), id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Ça m'inspire (membre, pas sur sa propre escale)",
            description = "Idempotent. Le nombre de personnes inspirées n'est renvoyé qu'à l'auteur.")
    @PutMapping("/{id}/inspiration")
    public EscaleView inspire(@PathVariable Long id, Authentication authentication) {
        User user = users.current(authentication);
        return escaleService.view(escaleService.inspire(user, id, true), user);
    }

    @Operation(summary = "Retirer son « Ça m'inspire »")
    @DeleteMapping("/{id}/inspiration")
    public EscaleView uninspire(@PathVariable Long id, Authentication authentication) {
        User user = users.current(authentication);
        return escaleService.view(escaleService.inspire(user, id, false), user);
    }

    @Operation(summary = "Masquer ou rétablir une escale (admin)")
    @PutMapping("/{id}/hidden")
    @PreAuthorize("hasRole('ADMIN')")
    public EscaleView hide(@PathVariable Long id, @Valid @RequestBody FlagRequest request, Authentication authentication) {
        return escaleService.view(escaleService.hide(id, request.value()), users.current(authentication));
    }

    @Operation(summary = "Mettre une escale à la une, ou l'en retirer (admin)", description = "Une seule à la fois.")
    @PutMapping("/{id}/featured")
    @PreAuthorize("hasRole('ADMIN')")
    public EscaleView feature(@PathVariable Long id, @Valid @RequestBody FlagRequest request, Authentication authentication) {
        return escaleService.view(escaleService.feature(id, request.value()), users.current(authentication));
    }

    @Operation(summary = "Image d'une escale (public, avec la clé de son URL)")
    @GetMapping("/{id}/image")
    public ResponseEntity<byte[]> image(@PathVariable Long id, @RequestParam(value = "v", required = false) String key) {
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePrivate())
                .body(escaleService.image(id, key));
    }
}
