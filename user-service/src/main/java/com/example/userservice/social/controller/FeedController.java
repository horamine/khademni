package com.example.userservice.social.controller;

import com.example.userservice.social.dto.CommentView;
import com.example.userservice.social.dto.FeedPage;
import com.example.userservice.social.dto.PostView;
import com.example.userservice.social.dto.StoryView;
import com.example.userservice.social.dto.TextRequest;
import com.example.userservice.social.service.FeedService;
import com.example.userservice.social.service.SocialPeople;
import com.example.userservice.social.service.StoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "Fil d'actualité", description = "Publications des membres et des entreprises. Lecture publique ; "
        + "publier, aimer, commenter et signaler demandent un compte. Aucun compteur n'est renvoyé.")
@RestController
@RequestMapping("/api/feed")
@RequiredArgsConstructor
public class FeedController {

    private final FeedService feedService;
    private final SocialPeople people;
    private final StoryService storyService;

    @Operation(summary = "Une page du fil (public)",
            description = "Les plus récentes d'abord ; before = id de la dernière publication déjà affichée ; "
                    + "following=true : seulement les personnes suivies (onglet Abonnements).")
    @GetMapping
    public FeedPage page(@RequestParam(required = false) Long before, @RequestParam(required = false) Integer size,
                         @RequestParam(defaultValue = "false") boolean following, Authentication authentication) {
        return feedService.page(before, size, people.reader(authentication), following);
    }

    @Operation(summary = "Stories : qui a navigué ces dernières 24 h",
            description = "Freelances et entreprises actifs depuis 24 h, ceux que je suis d'abord. Jamais moi, jamais un admin.")
    @GetMapping("/stories")
    public List<StoryView> stories(Authentication authentication) {
        return storyService.stories(people.current(authentication));
    }

    @Operation(summary = "Publier (2000 caractères au plus)")
    @PostMapping
    public PostView publish(@Valid @RequestBody TextRequest request, Authentication authentication) {
        return feedService.publish(request.content(), people.current(authentication));
    }

    @Operation(summary = "Supprimer une publication (son auteur ou un admin)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication authentication) {
        feedService.delete(id, people.current(authentication));
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "J'aime")
    @PutMapping("/{id}/like")
    public Map<String, Boolean> like(@PathVariable Long id, Authentication authentication) {
        return Map.of("liked", feedService.like(id, people.current(authentication)));
    }

    @Operation(summary = "Je n'aime plus")
    @DeleteMapping("/{id}/like")
    public Map<String, Boolean> unlike(@PathVariable Long id, Authentication authentication) {
        return Map.of("liked", feedService.unlike(id, people.current(authentication)));
    }

    @Operation(summary = "Tous les commentaires d'une publication (public), les plus anciens d'abord")
    @GetMapping("/{id}/comments")
    public List<CommentView> comments(@PathVariable Long id, Authentication authentication) {
        return feedService.comments(id, people.reader(authentication));
    }

    @Operation(summary = "Commenter (1000 caractères au plus)")
    @PostMapping("/{id}/comments")
    public CommentView comment(@PathVariable Long id, @Valid @RequestBody TextRequest request,
                               Authentication authentication) {
        return feedService.comment(id, request.content(), people.current(authentication));
    }

    @Operation(summary = "Supprimer un commentaire (son auteur ou un admin)")
    @DeleteMapping("/{id}/comments/{commentId}")
    public ResponseEntity<Void> deleteComment(@PathVariable Long id, @PathVariable Long commentId,
                                              Authentication authentication) {
        feedService.deleteComment(id, commentId, people.current(authentication));
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Signaler une publication à l'équipe (une fois par personne)")
    @PostMapping("/{id}/report")
    public ResponseEntity<Void> report(@PathVariable Long id, Authentication authentication) {
        feedService.report(id, people.current(authentication));
        return ResponseEntity.noContent().build();
    }
}
