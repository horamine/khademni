package com.freelance.projectservice.controller;

import com.freelance.projectservice.dto.ConversationDto;
import com.freelance.projectservice.security.CurrentUser;
import com.freelance.projectservice.service.ConversationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Conversations of the logged-in user. Access is checked in ConversationService. */
@RestController
@RequestMapping("/api/conversations")
@RequiredArgsConstructor
public class ConversationController {

    private final ConversationService conversationService;

    @GetMapping
    public List<ConversationDto> mine(Authentication authentication) {
        return conversationService.listFor(CurrentUser.id(authentication), CurrentUser.isAdmin(authentication));
    }

    @GetMapping("/{id}")
    public ConversationDto get(@PathVariable Long id, Authentication authentication) {
        return conversationService.get(id, CurrentUser.id(authentication), CurrentUser.isAdmin(authentication));
    }

    /** "Écrire" from an application or a contract (a contract carries its applicationId). */
    @PostMapping("/application/{applicationId}")
    public ConversationDto openForApplication(@PathVariable Long applicationId, Authentication authentication) {
        return conversationService.openForApplication(applicationId,
                CurrentUser.id(authentication), CurrentUser.isAdmin(authentication));
    }
}
