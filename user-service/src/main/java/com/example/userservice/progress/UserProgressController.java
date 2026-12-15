package com.example.userservice.progress;

import com.example.userservice.selection.service.SelectionUsers;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Guide", description = "Ce que l'utilisateur connecté a déjà vu du guide : visites en bulles "
        + "(tour.<page>) et étapes de la checklist de démarrage (checklist.<étape>).")
@RestController
@RequestMapping("/api/users/me/progress")
@RequiredArgsConstructor
public class UserProgressController {

    private final UserProgressService progressService;
    private final SelectionUsers users;

    @Operation(summary = "Clés déjà vues par l'utilisateur connecté")
    @GetMapping
    public List<String> mine(Authentication authentication) {
        return progressService.keys(users.current(authentication).getId());
    }

    @Operation(summary = "Marquer une clé comme vue", description = "Idempotent. Renvoie toutes les clés vues.")
    @PutMapping("/{key}")
    public List<String> mark(@PathVariable String key, Authentication authentication) {
        return progressService.mark(users.current(authentication).getId(), key);
    }
}
