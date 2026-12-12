package com.freelance.projectservice.service;

import com.freelance.projectservice.dto.ConversationDto;
import com.freelance.projectservice.dto.MessageDto;
import com.freelance.projectservice.dto.MessagePage;
import com.freelance.projectservice.entity.Conversation;
import com.freelance.projectservice.entity.Message;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.repository.ConversationRepository;
import com.freelance.projectservice.repository.MessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Messages of a conversation: history by pages, sending, read receipts.
 * Every call first checks that the user takes part in the conversation (or is an admin).
 */
@Service
@RequiredArgsConstructor
public class MessageService {

    public static final int DEFAULT_PAGE_SIZE = 30;
    public static final int MAX_PAGE_SIZE = 100;
    /** At most this many missed messages are sent back after a reconnection. */
    public static final int MAX_MISSED = 200;

    private final ConversationService conversationService;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final MessageRateLimiter rateLimiter;
    private final RealtimePublisher realtime;
    private final NotificationService notificationService;

    /** Name shown when an admin writes in a conversation. */
    public static final String KHADEMNI_TEAM = "Khademni";

    /**
     * One page of the history, oldest first. Without "before": the latest messages;
     * with "before": the messages older than that id (scrolling up).
     */
    public MessagePage history(Long conversationId, Long beforeId, Integer size, Long userId, boolean admin) {
        conversationService.checkAccess(conversationId, userId, admin);
        int pageSize = size == null ? DEFAULT_PAGE_SIZE : Math.max(1, Math.min(size, MAX_PAGE_SIZE));
        PageRequest page = PageRequest.of(0, pageSize + 1);
        List<Message> newestFirst = beforeId == null
                ? messageRepository.findByConversationIdOrderByIdDesc(conversationId, page)
                : messageRepository.findByConversationIdAndIdLessThanOrderByIdDesc(conversationId, beforeId, page);
        boolean hasMore = newestFirst.size() > pageSize;
        List<MessageDto> items = new ArrayList<>(newestFirst.subList(0, Math.min(pageSize, newestFirst.size()))
                .stream().map(MessageDto::of).toList());
        Collections.reverse(items);
        return new MessagePage(items, hasMore);
    }

    /** Messages sent after a given id, oldest first (reload after a lost connection). */
    public List<MessageDto> since(Long conversationId, Long afterId, Long userId, boolean admin) {
        conversationService.checkAccess(conversationId, userId, admin);
        return messageRepository.findByConversationIdAndIdGreaterThanOrderByIdAsc(conversationId,
                        afterId == null ? 0L : afterId, PageRequest.of(0, MAX_MISSED))
                .stream().map(MessageDto::of).toList();
    }

    public MessageDto send(Long conversationId, String rawContent, Long senderId, boolean admin) {
        Conversation conversation = conversationService.checkAccess(conversationId, senderId, admin);
        String content = rawContent == null ? "" : rawContent.strip();
        if (content.isEmpty()) {
            throw new ApiException(ErrorCode.MESSAGE_EMPTY);
        }
        if (content.length() > Message.MAX_LENGTH) {
            throw new ApiException(ErrorCode.MESSAGE_TOO_LONG);
        }
        rateLimiter.acquire(senderId);

        Message message = new Message();
        message.setConversationId(conversationId);
        message.setSenderId(senderId);
        message.setContent(content);
        message.setSentAt(LocalDateTime.now());
        Message saved = messageRepository.save(message);

        conversation.setLastMessageAt(saved.getSentAt());
        conversation.setLastMessagePreview(preview(content));
        conversation.setLastSenderId(senderId);
        conversationRepository.save(conversation);

        MessageDto dto = MessageDto.of(saved);
        for (Long userId : audience(conversation, senderId)) {
            realtime.toUser(userId, "MESSAGE", dto);
        }
        notifyRecipients(conversation, senderId);
        return dto;
    }

    /** "Nouveau message de …" for the participants other than the sender. */
    private void notifyRecipients(Conversation conversation, Long senderId) {
        ConversationDto names = conversationService.toDto(conversation, senderId);
        String senderName = senderId.equals(conversation.getClientId()) ? names.getClientName()
                : senderId.equals(conversation.getFreelancerId()) ? names.getFreelancerName()
                : KHADEMNI_TEAM;
        for (Long userId : List.of(conversation.getClientId(), conversation.getFreelancerId())) {
            if (!userId.equals(senderId)) {
                notificationService.notifyMessage(userId, conversation.getId(), names.getProjectTitle(), senderName);
            }
        }
    }

    /** Marks the other participant's messages as read and tells them. An admin reads without marking. */
    public int markRead(Long conversationId, Long userId, boolean admin) {
        Conversation conversation = conversationService.checkAccess(conversationId, userId, admin);
        if (!conversation.hasParticipant(userId)) {
            return 0;
        }
        LocalDateTime now = LocalDateTime.now();
        int updated = messageRepository.markReadBy(conversationId, userId, now);
        if (updated > 0) {
            Long other = userId.equals(conversation.getClientId())
                    ? conversation.getFreelancerId() : conversation.getClientId();
            realtime.toUser(other, "READ", Map.of(
                    "conversationId", conversationId, "readerId", userId, "readAt", now.toString()));
        }
        return updated;
    }

    /** Both participants (the sender too: their other tabs), and the sender if an admin wrote. */
    static Set<Long> audience(Conversation conversation, Long senderId) {
        Set<Long> users = new LinkedHashSet<>();
        users.add(conversation.getClientId());
        users.add(conversation.getFreelancerId());
        users.add(senderId);
        return users;
    }

    static String preview(String content) {
        String oneLine = content.replaceAll("\\s+", " ");
        return oneLine.length() <= Conversation.PREVIEW_LENGTH
                ? oneLine
                : oneLine.substring(0, Conversation.PREVIEW_LENGTH - 1) + "…";
    }
}
