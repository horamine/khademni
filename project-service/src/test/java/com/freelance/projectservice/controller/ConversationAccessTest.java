package com.freelance.projectservice.controller;

import com.freelance.projectservice.entity.Application;
import com.freelance.projectservice.entity.Conversation;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ConversationRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import com.freelance.projectservice.service.ConversationService;
import com.freelance.projectservice.service.UserNameClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static com.freelance.projectservice.security.TestTokens.bearer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Only the two participants of a conversation (and an admin) can open it. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class ConversationAccessTest {

    static final long CLIENT = 6L;
    static final long FREELANCER = 7L;
    static final long OTHER_FREELANCER = 8L;
    static final long OTHER_CLIENT = 9L;
    static final long ADMIN = 1L;

    @Autowired
    MockMvc mockMvc;
    @Autowired
    ProjectRepository projectRepository;
    @Autowired
    ApplicationRepository applicationRepository;
    @Autowired
    ConversationRepository conversationRepository;
    @Autowired
    ConversationService conversationService;

    @MockitoBean
    UserNameClient userNameClient;

    Application application;
    Conversation conversation;

    @BeforeEach
    void setUp() {
        when(userNameClient.namesOf(anyCollection())).thenReturn(Map.of(FREELANCER, "Karim"));
        when(userNameClient.companiesOf(anyCollection())).thenReturn(Map.of(CLIENT, "Dar Sfax"));

        Project project = new Project();
        project.setTitle("Site vitrine pour une pâtisserie");
        project.setDescription("Un site vitrine simple pour une pâtisserie de Sfax.");
        project.setBudget(1500.0);
        project.setStatus(ProjectStatus.OPEN);
        project.setClientId(CLIENT);
        project = projectRepository.save(project);

        application = new Application();
        application.setProjectId(project.getId());
        application.setFreelancerId(FREELANCER);
        application.setStatus("PENDING");
        application = applicationRepository.save(application);

        conversation = conversationService.openFor(application, project);
    }

    private String url() {
        return "/api/conversations/" + conversation.getId();
    }

    @Test
    void bothParticipantsAndTheAdminCanOpenTheConversation() throws Exception {
        mockMvc.perform(get(url()).header(HttpHeaders.AUTHORIZATION, bearer(CLIENT, "CLIENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.freelancerName").value("Karim"))
                .andExpect(jsonPath("$.clientName").value("Dar Sfax"))
                .andExpect(jsonPath("$.projectTitle").value("Site vitrine pour une pâtisserie"));
        mockMvc.perform(get(url()).header(HttpHeaders.AUTHORIZATION, bearer(FREELANCER, "FREELANCER")))
                .andExpect(status().isOk());
        mockMvc.perform(get(url()).header(HttpHeaders.AUTHORIZATION, bearer(ADMIN, "ADMIN")))
                .andExpect(status().isOk());
    }

    @Test
    void nobodyElseCanOpenIt() throws Exception {
        mockMvc.perform(get(url()).header(HttpHeaders.AUTHORIZATION, bearer(OTHER_FREELANCER, "FREELANCER")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CONVERSATION_NOT_YOURS"));
        mockMvc.perform(get(url()).header(HttpHeaders.AUTHORIZATION, bearer(OTHER_CLIENT, "CLIENT")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get(url())).andExpect(result ->
                assertThat(result.getResponse().getStatus()).isIn(401, 403));
    }

    @Test
    void theListOnlyHoldsTheUsersOwnConversations() throws Exception {
        String id = "$[?(@.id == " + conversation.getId() + ")]";
        mockMvc.perform(get("/api/conversations").header(HttpHeaders.AUTHORIZATION, bearer(FREELANCER, "FREELANCER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath(id).exists());
        mockMvc.perform(get("/api/conversations").header(HttpHeaders.AUTHORIZATION, bearer(OTHER_FREELANCER, "FREELANCER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath(id).doesNotExist());
    }

    @Test
    void writeFromAnApplicationOpensTheSameConversationForItsParticipantsOnly() throws Exception {
        String url = "/api/conversations/application/" + application.getId();
        mockMvc.perform(post(url).header(HttpHeaders.AUTHORIZATION, bearer(CLIENT, "CLIENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(conversation.getId()));
        mockMvc.perform(post(url).header(HttpHeaders.AUTHORIZATION, bearer(OTHER_CLIENT, "CLIENT")))
                .andExpect(status().isForbidden());
        assertThat(conversationRepository.findByApplicationId(application.getId())).isPresent();
    }

    @Test
    void anUnknownConversationIsNotFound() throws Exception {
        mockMvc.perform(get("/api/conversations/999999").header(HttpHeaders.AUTHORIZATION, bearer(CLIENT, "CLIENT")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("CONVERSATION_NOT_FOUND"));
    }
}
