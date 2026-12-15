package com.freelance.projectservice.controller;

import com.freelance.projectservice.dto.ConversationDto;
import com.freelance.projectservice.dto.MessageDto;
import com.freelance.projectservice.dto.MessagePage;
import com.freelance.projectservice.dto.SendMessageRequest;
import com.freelance.projectservice.security.CurrentUser;
import com.freelance.projectservice.service.ConversationService;
import com.freelance.projectservice.service.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Conversations of the logged-in user. Access is checked in ConversationService. */
@RestController
@RequestMapping("/api/conversations")
@RequiredArgsConstructor
public class ConversationController {

    private final ConversationService conversationService;
    private final MessageService messageService;

    @GetMapping
    public List<ConversationDto> mine(Authentication authentication) {
        return conversationService.listFor(CurrentUser.id(authentication), CurrentUser.isAdmin(authentication));
    }

    @GetMapping("/{id}")
    public ConversationDto get(@PathVariable Long id, Authentication authentication) {
        return conversationService.get(id, CurrentUser.id(authentication), CurrentUser.isAdmin(authentication));
    }

    /** History by pages, oldest first: the latest messages, or those before a message id. */
    @GetMapping("/{id}/messages")
    public MessagePage messages(@PathVariable Long id,
                                @RequestParam(required = false) Long before,
                                @RequestParam(required = false) Integer size,
                                Authentication authentication) {
        return messageService.history(id, before, size,
                CurrentUser.id(authentication), CurrentUser.isAdmin(authentication));
    }

    /** Messages sent after a message id: what the client missed while its connection was down. */
    @GetMapping("/{id}/messages/after/{messageId}")
    public List<MessageDto> messagesAfter(@PathVariable Long id, @PathVariable Long messageId,
                                          Authentication authentication) {
        return messageService.since(id, messageId,
                CurrentUser.id(authentication), CurrentUser.isAdmin(authentication));
    }

    @PostMapping("/{id}/messages")
    public MessageDto send(@PathVariable Long id, @RequestBody SendMessageRequest request,
                           Authentication authentication) {
        return messageService.send(id, request.getContent(),
                CurrentUser.id(authentication), CurrentUser.isAdmin(authentication));
    }

    @PutMapping("/{id}/read")
    public Map<String, Integer> markRead(@PathVariable Long id, Authentication authentication) {
        return Map.of("updated", messageService.markRead(id,
                CurrentUser.id(authentication), CurrentUser.isAdmin(authentication)));
    }

    /** « Contacter » an offer or « Envoyer un message » from the feed: the direct conversation with a member. */
    @PostMapping("/direct/{userId}")
    public ConversationDto openDirect(@PathVariable Long userId, Authentication authentication) {
        return conversationService.openDirect(CurrentUser.id(authentication), userId);
    }

    /** "Écrire" from an application or a contract (a contract carries its applicationId). */
    @PostMapping("/application/{applicationId}")
    public ConversationDto openForApplication(@PathVariable Long applicationId, Authentication authentication) {
        return conversationService.openForApplication(applicationId,
                CurrentUser.id(authentication), CurrentUser.isAdmin(authentication));
    }
}
