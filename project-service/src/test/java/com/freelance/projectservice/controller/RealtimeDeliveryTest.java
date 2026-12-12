package com.freelance.projectservice.controller;

import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Conversation;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import com.freelance.projectservice.service.ConversationService;
import com.freelance.projectservice.service.MessageService;
import com.freelance.projectservice.service.UserNameClient;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.messaging.converter.JacksonJsonMessageConverter;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.lang.reflect.Type;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static com.freelance.projectservice.security.TestTokens.bearer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;

/** A real STOMP client: a message reaches the other participant, and nobody else. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class RealtimeDeliveryTest {

    static final long CLIENT = 2006L;
    static final long FREELANCER = 2007L;
    static final long INTRUDER = 2008L;

    @LocalServerPort
    int port;
    @Autowired
    ProjectRepository projectRepository;
    @Autowired
    ApplicationRepository applicationRepository;
    @Autowired
    ConversationService conversationService;
    @Autowired
    MessageService messageService;

    @MockitoBean
    UserNameClient userNameClient;

    private final List<StompSession> sessions = new ArrayList<>();

    @AfterEach
    void disconnect() {
        sessions.forEach(StompSession::disconnect);
    }

    private StompSession connect(String authorization) throws Exception {
        WebSocketStompClient client = new WebSocketStompClient(new StandardWebSocketClient());
        client.setMessageConverter(new JacksonJsonMessageConverter());
        WebSocketHttpHeaders handshake = new WebSocketHttpHeaders();
        handshake.setOrigin("http://localhost:4200");
        StompHeaders connect = new StompHeaders();
        if (authorization != null) connect.add("Authorization", authorization);
        StompSession session = client.connectAsync("ws://localhost:" + port + "/ws", handshake, connect,
                new StompSessionHandlerAdapter() { }).get(5, TimeUnit.SECONDS);
        sessions.add(session);
        return session;
    }

    private static BlockingQueue<Map<String, Object>> listen(StompSession session) {
        BlockingQueue<Map<String, Object>> events = new LinkedBlockingQueue<>();
        session.subscribe("/user/queue/events", new StompFrameHandler() {
            @Override
            public Type getPayloadType(StompHeaders headers) {
                return Map.class;
            }

            @Override
            @SuppressWarnings("unchecked")
            public void handleFrame(StompHeaders headers, Object payload) {
                events.add((Map<String, Object>) payload);
            }
        });
        return events;
    }

    @Test
    void aMessageReachesTheOtherParticipantOnly() throws Exception {
        when(userNameClient.namesOf(anyCollection())).thenReturn(Map.of());
        when(userNameClient.companiesOf(anyCollection())).thenReturn(Map.of());
        Project project = new Project();
        project.setTitle("Logo pour une coopérative");
        project.setDescription("Un logo et une charte simple pour une coopérative d'huile d'olive.");
        project.setBudget(900.0);
        project.setStatus(ProjectStatus.OPEN);
        project.setClientId(CLIENT);
        project = projectRepository.save(project);
        Application application = new Application();
        application.setProjectId(project.getId());
        application.setFreelancerId(FREELANCER);
        application.setStatus("PENDING");
        application = applicationRepository.save(application);
        Conversation conversation = conversationService.openFor(application, project);

        BlockingQueue<Map<String, Object>> freelancerEvents = listen(connect(bearer(FREELANCER, "FREELANCER")));
        BlockingQueue<Map<String, Object>> intruderEvents = listen(connect(bearer(INTRUDER, "FREELANCER")));
        Thread.sleep(300); // let the subscriptions register

        messageService.send(conversation.getId(), "Bienvenue à bord !", CLIENT, false);

        Map<String, Object> event = freelancerEvents.poll(5, TimeUnit.SECONDS);
        assertThat(event).isNotNull();
        assertThat(event.get("type")).isEqualTo("MESSAGE");
        @SuppressWarnings("unchecked")
        Map<String, Object> payload = (Map<String, Object>) event.get("payload");
        assertThat(payload.get("content")).isEqualTo("Bienvenue à bord !");
        assertThat(intruderEvents.poll(1, TimeUnit.SECONDS)).isNull();
    }

    @Test
    void aConnectionWithoutTokenIsRefused() {
        // The server answers CONNECT with an ERROR frame: the session never opens
        assertThat(catchThrowable(() -> connect(null))).isNotNull();
        assertThat(catchThrowable(() -> connect("Bearer pas.un.jeton"))).isNotNull();
    }
}
