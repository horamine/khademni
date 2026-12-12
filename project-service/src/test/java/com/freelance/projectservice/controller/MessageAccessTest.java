package com.freelance.projectservice.controller;

import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Conversation;
import com.freelance.projectservice.entity.Message;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.MessageRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import com.freelance.projectservice.service.ConversationService;
import com.freelance.projectservice.service.UserNameClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

import static com.freelance.projectservice.security.TestTokens.bearer;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Messages: only the participants (and an admin) read or write; length and rate limits.
 * Each test uses its own user ids, because the rate limit is kept per person for the whole run.
 */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class MessageAccessTest {

    private static final AtomicLong IDS = new AtomicLong(1000);

    @Autowired
    MockMvc mockMvc;
    @Autowired
    ProjectRepository projectRepository;
    @Autowired
    ApplicationRepository applicationRepository;
    @Autowired
    MessageRepository messageRepository;
    @Autowired
    ConversationService conversationService;

    @MockitoBean
    UserNameClient userNameClient;

    long client;
    long freelancer;
    long intruder;
    Conversation conversation;

    @BeforeEach
    void setUp() {
        when(userNameClient.namesOf(anyCollection())).thenReturn(Map.of());
        when(userNameClient.companiesOf(anyCollection())).thenReturn(Map.of());
        client = IDS.incrementAndGet();
        freelancer = IDS.incrementAndGet();
        intruder = IDS.incrementAndGet();

        Project project = new Project();
        project.setTitle("Application de réservation");
        project.setDescription("Une application de réservation pour un hammam de Tunis.");
        project.setBudget(4800.0);
        project.setStatus(ProjectStatus.OPEN);
        project.setClientId(client);
        project = projectRepository.save(project);

        Application application = new Application();
        application.setProjectId(project.getId());
        application.setFreelancerId(freelancer);
        application.setStatus("PENDING");
        application = applicationRepository.save(application);
        conversation = conversationService.openFor(application, project);
    }

    private String messages() {
        return "/api/conversations/" + conversation.getId() + "/messages";
    }

    private ResultActions send(long userId, String role, String content) throws Exception {
        return mockMvc.perform(post(messages())
                .header(HttpHeaders.AUTHORIZATION, bearer(userId, role))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(content)));
    }

    private static String body(String content) {
        StringBuilder sb = new StringBuilder("{\"content\":\"");
        for (char c : content.toCharArray()) {
            switch (c) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                default -> sb.append(c);
            }
        }
        return sb.append("\"}").toString();
    }

    @Test
    void participantsWriteAndReadTheConversation() throws Exception {
        send(client, "CLIENT", "Bonjour, pouvez-vous commencer lundi ?")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.senderId").value(client))
                .andExpect(jsonPath("$.readAt").doesNotExist());
        send(freelancer, "FREELANCER", "Oui, sans problème.").andExpect(status().isOk());

        mockMvc.perform(get(messages()).header(HttpHeaders.AUTHORIZATION, bearer(freelancer, "FREELANCER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].content").value("Bonjour, pouvez-vous commencer lundi ?"))
                .andExpect(jsonPath("$.hasMore").value(false));
    }

    @Test
    void someoneElseCanNeitherReadNorWrite() throws Exception {
        send(client, "CLIENT", "Message privé").andExpect(status().isOk());

        send(intruder, "FREELANCER", "Je m'invite").andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CONVERSATION_NOT_YOURS"));
        mockMvc.perform(get(messages()).header(HttpHeaders.AUTHORIZATION, bearer(intruder, "CLIENT")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get(messages() + "/after/0").header(HttpHeaders.AUTHORIZATION, bearer(intruder, "CLIENT")))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/conversations/" + conversation.getId() + "/read")
                        .header(HttpHeaders.AUTHORIZATION, bearer(intruder, "CLIENT")))
                .andExpect(status().isForbidden());
    }

    @Test
    void theAdminCanReadAndWrite() throws Exception {
        send(1L, "ADMIN", "Bonjour, ici l'équipe Khademni.").andExpect(status().isOk());
        mockMvc.perform(get(messages()).header(HttpHeaders.AUTHORIZATION, bearer(1L, "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)));
    }

    @Test
    void aMessageHasBetweenOneAnd2000Characters() throws Exception {
        send(client, "CLIENT", "   ").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MESSAGE_EMPTY"));
        send(client, "CLIENT", "a".repeat(2001)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MESSAGE_TOO_LONG"));
        send(client, "CLIENT", "a".repeat(2000)).andExpect(status().isOk());
    }

    @Test
    void htmlIsKeptAsPlainText() throws Exception {
        String html = "<img src=x onerror=alert(1)> <b>gras</b>";
        send(client, "CLIENT", html).andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value(html));
    }

    @Test
    void theTwentyFirstMessageInAMinuteIsRefused() throws Exception {
        for (int i = 1; i <= 20; i++) {
            send(freelancer, "FREELANCER", "Message " + i).andExpect(status().isOk());
        }
        send(freelancer, "FREELANCER", "Un de trop").andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("MESSAGE_RATE_LIMITED"));
        // The other participant is not blocked
        send(client, "CLIENT", "Je peux encore écrire").andExpect(status().isOk());
    }

    @Test
    void theHistoryComesByPagesAndMissedMessagesCanBeReloaded() throws Exception {
        long first = 0;
        for (int i = 1; i <= 35; i++) {
            Message m = new Message();
            m.setConversationId(conversation.getId());
            m.setSenderId(i % 2 == 0 ? client : freelancer);
            m.setContent("Message " + i);
            m.setSentAt(LocalDateTime.now().minusMinutes(40 - i));
            long id = messageRepository.save(m).getId();
            if (i == 1) first = id;
        }
        String auth = bearer(client, "CLIENT");
        mockMvc.perform(get(messages()).header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(jsonPath("$.items", hasSize(30)))
                .andExpect(jsonPath("$.items[0].content").value("Message 6"))
                .andExpect(jsonPath("$.items[29].content").value("Message 35"))
                .andExpect(jsonPath("$.hasMore").value(true));
        mockMvc.perform(get(messages()).param("before", String.valueOf(first + 5)).header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(jsonPath("$.items", hasSize(5)))
                .andExpect(jsonPath("$.items[0].content").value("Message 1"))
                .andExpect(jsonPath("$.hasMore").value(false));
        mockMvc.perform(get(messages() + "/after/" + (first + 32)).header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].content").value("Message 34"));
    }

    @Test
    void readingMarksTheOtherParticipantsMessagesAsRead() throws Exception {
        send(client, "CLIENT", "Premier").andExpect(status().isOk());
        send(client, "CLIENT", "Second").andExpect(status().isOk());
        String freelancerAuth = bearer(freelancer, "FREELANCER");
        String unread = "$[?(@.id == " + conversation.getId() + ")].unreadCount";

        mockMvc.perform(get("/api/conversations").header(HttpHeaders.AUTHORIZATION, freelancerAuth))
                .andExpect(jsonPath(unread).value(2));
        mockMvc.perform(put("/api/conversations/" + conversation.getId() + "/read")
                        .header(HttpHeaders.AUTHORIZATION, freelancerAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.updated").value(2));
        mockMvc.perform(get("/api/conversations").header(HttpHeaders.AUTHORIZATION, freelancerAuth))
                .andExpect(jsonPath(unread).value(0))
                .andExpect(jsonPath("$[?(@.id == " + conversation.getId() + ")].lastMessagePreview").value("Second"));
        mockMvc.perform(get(messages()).header(HttpHeaders.AUTHORIZATION, bearer(client, "CLIENT")))
                .andExpect(jsonPath("$.items[0].readAt").exists());
    }
}
