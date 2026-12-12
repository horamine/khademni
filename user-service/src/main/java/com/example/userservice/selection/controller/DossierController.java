package com.example.userservice.selection.controller;

import com.example.userservice.entity.User;
import com.example.userservice.selection.dto.DossierRequest;
import com.example.userservice.selection.dto.DossierView;
import com.example.userservice.selection.dto.ProofRequest;
import com.example.userservice.selection.entity.DossierStatus;
import com.example.userservice.selection.service.DossierService;
import com.example.userservice.selection.service.SelectionUsers;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Tag(name = "Sélection — dossiers d'admission", description = "Un dossier par promotion, pour un métier. "
        + "Statuts : BROUILLON -> DEPOSE -> EN_EXAMEN -> ADMIS ou PAS_ENCORE. Une preuve par critère du standard.")
@RestController
@RequestMapping("/api/selection/dossiers")
@RequiredArgsConstructor
public class DossierController {

    private final DossierService dossierService;
    private final SelectionUsers users;

    @Operation(summary = "Ouvrir un dossier (freelance)",
            description = "Brouillon dans la promotion ouverte, pour un métier de cette promotion. Un seul par promotion.")
    @PostMapping
    @PreAuthorize("hasRole('FREELANCER')")
    public ResponseEntity<DossierView> create(@Valid @RequestBody DossierRequest request, Authentication authentication) {
        User user = users.current(authentication);
        return ResponseEntity.ok(dossierService.view(dossierService.create(request.tradeId(), user), user));
    }

    @Operation(summary = "Mes dossiers (freelance)", description = "Du plus récent au plus ancien.")
    @GetMapping("/mine")
    public List<DossierView> mine(Authentication authentication) {
        return dossierService.mine(users.current(authentication));
    }

    @Operation(summary = "Tous les dossiers (admin)", description = "Filtres facultatifs : statut et promotion.")
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<DossierView> search(@RequestParam(required = false) DossierStatus status,
                                    @RequestParam(required = false) Long promotionId,
                                    Authentication authentication) {
        return dossierService.search(status, promotionId, users.current(authentication));
    }

    @Operation(summary = "Un dossier", description = "Lisible par son auteur, ses examinateurs et l'admin.")
    @GetMapping("/{id}")
    public DossierView get(@PathVariable Long id, Authentication authentication) {
        User user = users.current(authentication);
        return dossierService.view(dossierService.readable(id, user), user);
    }

    @Operation(summary = "Supprimer un brouillon (auteur)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDraft(@PathVariable Long id, Authentication authentication) {
        dossierService.deleteDraft(id, users.current(authentication));
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Donner la preuve d'un critère LINK, VIDEO ou TEXT (auteur, brouillon)",
            description = "value : adresse http(s) pour LINK et VIDEO, texte de 4000 caractères au plus pour TEXT.")
    @PutMapping("/{id}/proofs/{criterionId}")
    public DossierView putProof(@PathVariable Long id, @PathVariable Long criterionId,
                                @Valid @RequestBody ProofRequest request, Authentication authentication) {
        User user = users.current(authentication);
        dossierService.putProof(id, criterionId, request.value(), user);
        return dossierService.view(dossierService.get(id), user);
    }

    @Operation(summary = "Envoyer le fichier d'un critère FILE (auteur, brouillon)",
            description = "PDF, ou image JPG, PNG ou WebP ; 5 Mo au plus.")
    @PostMapping(path = "/{id}/proofs/{criterionId}/file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DossierView uploadProof(@PathVariable Long id, @PathVariable Long criterionId,
                                   @RequestParam("file") MultipartFile file, Authentication authentication) {
        User user = users.current(authentication);
        dossierService.uploadProof(id, criterionId, file, user);
        return dossierService.view(dossierService.get(id), user);
    }

    @Operation(summary = "Télécharger le fichier d'une preuve", description = "Auteur, examinateurs et admin.")
    @GetMapping("/{id}/proofs/{criterionId}/file")
    public ResponseEntity<byte[]> proofFile(@PathVariable Long id, @PathVariable Long criterionId,
                                            Authentication authentication) {
        DossierService.ProofFile file = dossierService.proofFile(id, criterionId, users.current(authentication));
        String name = "preuve-" + id + "-" + criterionId + (file.pdf() ? ".pdf" : ".jpg");
        return ResponseEntity.ok()
                .contentType(file.pdf() ? MediaType.APPLICATION_PDF : MediaType.IMAGE_JPEG)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore())
                .body(file.bytes());
    }

    @Operation(summary = "Retirer la preuve d'un critère (auteur, brouillon)")
    @DeleteMapping("/{id}/proofs/{criterionId}")
    public DossierView deleteProof(@PathVariable Long id, @PathVariable Long criterionId, Authentication authentication) {
        User user = users.current(authentication);
        dossierService.deleteProof(id, criterionId, user);
        return dossierService.view(dossierService.get(id), user);
    }

    @Operation(summary = "Déposer le dossier (auteur)", description = "Refusé si un critère n'a pas de preuve "
            + "(DOSSIER_INCOMPLETE) ou si la promotion est close (PROMOTION_CLOSED).")
    @PostMapping("/{id}/submit")
    public DossierView submit(@PathVariable Long id, Authentication authentication) {
        User user = users.current(authentication);
        return dossierService.view(dossierService.submit(id, user), user);
    }
}
