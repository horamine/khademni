package com.example.userservice.social.controller;

import com.example.userservice.social.dto.Author;
import com.example.userservice.social.service.FollowService;
import com.example.userservice.social.service.SocialPeople;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "Abonnements", description = "« + Suivre » un membre ou une entreprise, et les suggestions « À suivre ».")
@RestController
@RequestMapping("/api/follows")
@RequiredArgsConstructor
public class FollowController {

    private final FollowService followService;
    private final SocialPeople people;

    @Operation(summary = "Suivre quelqu'un")
    @PutMapping("/{userId}")
    public Map<String, Boolean> follow(@PathVariable Long userId, Authentication authentication) {
        return Map.of("following", followService.follow(people.current(authentication), userId));
    }

    @Operation(summary = "Ne plus suivre quelqu'un")
    @DeleteMapping("/{userId}")
    public Map<String, Boolean> unfollow(@PathVariable Long userId, Authentication authentication) {
        return Map.of("following", followService.unfollow(people.current(authentication), userId));
    }

    @Operation(summary = "Suggestions « À suivre » (public)",
            description = "Auteurs récents du fil puis nouveaux membres, sauf soi-même et les personnes déjà suivies.")
    @GetMapping("/suggestions")
    public List<Author> suggestions(@RequestParam(required = false) Integer size, Authentication authentication) {
        return followService.suggestions(people.reader(authentication), size);
    }
}
