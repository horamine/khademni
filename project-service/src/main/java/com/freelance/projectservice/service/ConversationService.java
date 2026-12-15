package com.freelance.projectservice.service;

import com.freelance.projectservice.dto.ConversationDto;
import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.Conversation;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ConversationRepository;
import com.freelance.projectservice.repository.MessageRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Conversations between a freelancer and a company. Rules:
 * - one conversation per application, opened when the freelancer applies;
 * - the contract made from the application is linked to the same conversation;
 * - only the two participants and an admin can read it or write in it.
 */
@Service
@RequiredArgsConstructor
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final ApplicationRepository applicationRepository;
    private final ProjectRepository projectRepository;
    private final UserNameClient userNameClient;
    private final MessageRepository messageRepository;

    /** Opens the conversation of an application (or returns the one already open). */
    public Conversation openFor(Application application, Project project) {
        return conversationRepository.findByApplicationId(application.getId()).orElseGet(() -> {
            Conversation conversation = new Conversation();
            conversation.setApplicationId(application.getId());
            conversation.setProjectId(project.getId());
            conversation.setClientId(project.getClientId());
            conversation.setFreelancerId(application.getFreelancerId());
            try {
                return conversationRepository.saveAndFlush(conversation);
            } catch (DataIntegrityViolationException e) {
                // Opened at the same moment by another request
                return conversationRepository.findByApplicationId(application.getId()).orElseThrow(() -> e);
            }
        });
    }

    /**
     * "Écrire" from an application or a contract: the conversation of that application,
     * opened if it does not exist yet (applications sent before the messaging feature).
     */
    public ConversationDto openForApplication(Long applicationId, Long userId, boolean admin) {
        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ApiException(ErrorCode.APPLICATION_NOT_FOUND));
        Project project = projectRepository.findById(application.getProjectId())
                .orElseThrow(() -> new ApiException(ErrorCode.PROJECT_NOT_FOUND));
        boolean participant = userId.equals(application.getFreelancerId()) || userId.equals(project.getClientId());
        if (!participant && !admin) {
            throw new ApiException(ErrorCode.CONVERSATION_NOT_YOURS);
        }
        if (project.getClientId() == null) {
            throw new ApiException(ErrorCode.PROJECT_NOT_FOUND);
        }
        return toDto(openFor(application, project), userId);
    }

    /**
     * « Contacter » / « Envoyer un message »: the direct conversation between the user and
     * another member, opened if it does not exist yet. Two people share one direct conversation.
     */
    public ConversationDto openDirect(Long userId, Long otherId) {
        if (otherId == null || otherId.equals(userId)) {
            throw new ApiException(ErrorCode.CONVERSATION_WITH_SELF);
        }
        String key = Conversation.directKey(userId, otherId);
        Conversation conversation = conversationRepository.findByDirectKey(key).orElseGet(() -> {
            Conversation created = new Conversation();
            created.setDirectKey(key);
            created.setClientId(userId);
            created.setFreelancerId(otherId);
            try {
                return conversationRepository.saveAndFlush(created);
            } catch (DataIntegrityViolationException e) {
                // Opened at the same moment by the other person
                return conversationRepository.findByDirectKey(key).orElseThrow(() -> e);
            }
        });
        return toDto(conversation, userId);
    }

    /** The contract follows the conversation of its application. */
    public void linkContract(Contract contract) {
        conversationRepository.findByApplicationId(contract.getApplicationId()).ifPresent(conversation -> {
            conversation.setContractId(contract.getId());
            conversationRepository.save(conversation);
        });
    }

    /** Conversations of the user, most recent first; an admin sees all of them. */
    public List<ConversationDto> listFor(Long userId, boolean admin) {
        List<Conversation> conversations = admin
                ? conversationRepository.findAllRecentFirst()
                : conversationRepository.findAllOfUser(userId);
        return toDtos(conversations, userId);
    }

    public ConversationDto get(Long id, Long userId, boolean admin) {
        return toDto(checkAccess(id, userId, admin), userId);
    }

    /** The conversation, if the user takes part in it (or is an admin). */
    public Conversation checkAccess(Long id, Long userId, boolean admin) {
        Conversation conversation = conversationRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.CONVERSATION_NOT_FOUND));
        if (!admin && !conversation.hasParticipant(userId)) {
            throw new ApiException(ErrorCode.CONVERSATION_NOT_YOURS);
        }
        return conversation;
    }

    public ConversationDto toDto(Conversation conversation, Long userId) {
        return toDtos(List.of(conversation), userId).get(0);
    }

    /** Adds the project title and both names, with one query and two user-service calls per list. */
    private List<ConversationDto> toDtos(List<Conversation> conversations, Long userId) {
        if (conversations.isEmpty()) {
            return List.of();
        }
        Map<Long, String> titles = new HashMap<>();
        projectRepository.findAllById(conversations.stream().map(Conversation::getProjectId)
                        .filter(java.util.Objects::nonNull).collect(Collectors.toSet()))
                .forEach(p -> titles.put(p.getId(), p.getTitle()));
        Set<Long> clientIds = new HashSet<>();
        Set<Long> freelancerIds = new HashSet<>();
        conversations.forEach(c -> {
            if (c.isDirect()) {
                // Either side of a direct conversation can be a company or a freelancer
                clientIds.add(c.getFreelancerId());
                freelancerIds.add(c.getClientId());
            }
            clientIds.add(c.getClientId());
            freelancerIds.add(c.getFreelancerId());
        });
        Map<Long, String> companies = userNameClient.companiesOf(clientIds);
        Map<Long, String> names = userNameClient.namesOf(freelancerIds);
        Map<Long, Long> unread = unreadCounts(conversations, userId);

        return conversations.stream().map(c -> {
            ConversationDto dto = new ConversationDto();
            dto.setId(c.getId());
            dto.setProjectId(c.getProjectId());
            dto.setProjectTitle(titles.get(c.getProjectId()));
            dto.setApplicationId(c.getApplicationId());
            dto.setContractId(c.getContractId());
            dto.setClientId(c.getClientId());
            dto.setDirect(c.isDirect());
            if (c.isDirect()) {
                dto.setClientName(displayName(c.getClientId(), companies, names));
                dto.setFreelancerName(displayName(c.getFreelancerId(), companies, names));
            } else {
                dto.setClientName(companies.get(c.getClientId()));
                dto.setFreelancerName(names.get(c.getFreelancerId()));
            }
            dto.setFreelancerId(c.getFreelancerId());
            dto.setCreatedAt(c.getCreatedAt());
            dto.setLastMessageAt(c.getLastMessageAt());
            dto.setLastMessagePreview(c.getLastMessagePreview());
            dto.setLastSenderId(c.getLastSenderId());
            dto.setUnreadCount(unread.getOrDefault(c.getId(), 0L));
            return dto;
        }).collect(Collectors.toList());
    }

    /** In a direct conversation: the company name of a client, else the person's name. */
    private static String displayName(Long id, Map<Long, String> companies, Map<Long, String> names) {
        String company = companies.get(id);
        return company != null ? company : names.get(id);
    }

    /** Messages of the other participant that the user has not read, per conversation (one query). */
    private Map<Long, Long> unreadCounts(List<Conversation> conversations, Long userId) {
        Map<Long, Long> counts = new HashMap<>();
        List<Long> ids = conversations.stream().filter(c -> c.hasParticipant(userId)).map(Conversation::getId).toList();
        if (!ids.isEmpty()) {
            for (Object[] row : messageRepository.countUnread(ids, userId)) {
                counts.put((Long) row[0], ((Number) row[1]).longValue());
            }
        }
        return counts;
    }
}
