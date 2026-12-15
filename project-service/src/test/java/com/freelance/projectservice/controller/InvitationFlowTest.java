package com.freelance.projectservice.controller;

import com.freelance.projectservice.entity.NotificationType;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ApplicationRepository;
import com.freelance.projectservice.repository.ConversationRepository;
import com.freelance.projectservice.repository.NotificationRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import com.freelance.projectservice.service.MembershipClient;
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

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

import static com.freelance.projectservice.security.TestTokens.bearer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The whole invitation, over HTTP and the database: roles, rules, application and conversation. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class InvitationFlowTest {

    private static final AtomicLong IDS = new AtomicLong(7000);

    @Autowired
    MockMvc mockMvc;
    @Autowired
    ProjectRepository projectRepository;
    @Autowired
    ApplicationRepository applicationRepository;
    @Autowired
    ConversationRepository conversationRepository;
    @Autowired
    NotificationRepository notificationRepository;
    @MockitoBean
    MembershipClient membershipClient;
    @MockitoBean
    UserNameClient userNameClient;

    long company;
    long member;
    Project project;

    @BeforeEach
    void setUp() {
        company = IDS.incrementAndGet();
        member = IDS.incrementAndGet();
        when(membershipClient.isMember(anyLong())).thenReturn(false);
        when(membershipClient.isMember(member)).thenReturn(true);
        when(userNameClient.namesOf(anyCollection())).thenReturn(Map.of(member, "Yasmine Trabelsi"));
        when(userNameClient.companiesOf(anyCollection())).thenReturn(Map.of(company, "Dar Sfax"));
        project = new Project();
        project.setTitle("Site vitrine");
        project.setDescription("Un site vitrine pour une maison d'hôtes à Djerba.");
        project.setBudget(1500.0);
        project.setClientId(company);
        project.setStatus(ProjectStatus.OPEN);
        project = projectRepository.save(project);
    }

    private String body(long freelancerId, String message) {
        return "{\"projectId\":" + project.getId() + ",\"freelancerId\":" + freelancerId
                + (message == null ? "" : ",\"message\":\"" + message + "\"") + "}";
    }

    private org.springframework.test.web.servlet.ResultActions invite(long freelancerId, String message, String role) throws Exception {
        return mockMvc.perform(post("/api/invitations").contentType(MediaType.APPLICATION_JSON).content(body(freelancerId, message))
                .header(HttpHeaders.AUTHORIZATION, bearer(company, role)));
    }

    private long countNotifications(long userId, NotificationType type) {
        return notificationRepository.findAll().stream().filter(n -> n.getUserId() == userId && n.getType() == type).count();
    }

    @Test
    void inviteThenAccept() throws Exception {
        invite(member, "Votre portfolio nous plaît.", "CLIENT")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.companyName").value("Dar Sfax"));
        assertThat(countNotifications(member, NotificationType.INVITATION_RECEIVED)).isEqualTo(1);

        // Not twice
        invite(member, null, "CLIENT").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ALREADY_INVITED"));

        String json = mockMvc.perform(get("/api/invitations/mine").header(HttpHeaders.AUTHORIZATION, bearer(member, "FREELANCER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].projectTitle").value("Site vitrine"))
                .andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(json.replaceAll("(?s)^\\[\\{\"id\":(\\d+).*", "$1"));

        mockMvc.perform(put("/api/invitations/" + id + "/accept").header(HttpHeaders.AUTHORIZATION, bearer(member, "FREELANCER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        var applications = applicationRepository.findByProjectId(project.getId());
        assertThat(applications).hasSize(1);
        assertThat(applications.get(0).getFreelancerId()).isEqualTo(member);
        var conversation = conversationRepository.findByApplicationId(applications.get(0).getId()).orElseThrow();
        assertThat(conversation.getLastMessagePreview()).isEqualTo("Votre portfolio nous plaît.");
        assertThat(countNotifications(company, NotificationType.INVITATION_ACCEPTED)).isEqualTo(1);

        mockMvc.perform(put("/api/invitations/" + id + "/decline").header(HttpHeaders.AUTHORIZATION, bearer(member, "FREELANCER")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVITATION_ALREADY_ANSWERED"));

        // The company sees what it sent to this freelancer
        mockMvc.perform(get("/api/invitations/sent").param("freelancerId", String.valueOf(member))
                        .header(HttpHeaders.AUTHORIZATION, bearer(company, "CLIENT")))
                .andExpect(jsonPath("$[0].status").value("ACCEPTED"))
                .andExpect(jsonPath("$[0].applicationId").value(applications.get(0).getId()));
        // ...and, without a freelancer, everything it sent (its start checklist)
        mockMvc.perform(get("/api/invitations/sent")
                        .header(HttpHeaders.AUTHORIZATION, bearer(company, "CLIENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].freelancerId").value(member));
    }

    @Test
    void theRulesAnswerWithTheirCode() throws Exception {
        invite(member + 1000, null, "CLIENT").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVITEE_NOT_MEMBER"));
        project.setStatus(ProjectStatus.COMPLETED);
        projectRepository.save(project);
        invite(member, null, "CLIENT").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PROJECT_NOT_OPEN"));
        assertThat(countNotifications(member, NotificationType.INVITATION_RECEIVED)).isZero();
    }

    @Test
    void aMessageOfMoreThan1000CharactersIsRefused() throws Exception {
        invite(member, "x".repeat(1001), "CLIENT").andExpect(status().isBadRequest());
    }

    @Test
    void eachRoleDoesItsPart() throws Exception {
        // A freelancer does not invite, a company does not answer
        invite(member, null, "FREELANCER").andExpect(status().isForbidden());
        mockMvc.perform(put("/api/invitations/1/accept").header(HttpHeaders.AUTHORIZATION, bearer(company, "CLIENT")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/invitations/mine").header(HttpHeaders.AUTHORIZATION, bearer(company, "CLIENT")))
                .andExpect(status().isForbidden());
        // Without a token: refused (this service answers 403, like its other endpoints)
        mockMvc.perform(get("/api/invitations/mine")).andExpect(status().isForbidden());
        assertThat(applicationRepository.findByProjectId(project.getId())).isEqualTo(List.of());
    }

    @Test
    void anotherCompanyCannotInviteToThisProject() throws Exception {
        mockMvc.perform(post("/api/invitations").contentType(MediaType.APPLICATION_JSON).content(body(member, null))
                        .header(HttpHeaders.AUTHORIZATION, bearer(company + 5000, "CLIENT")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PROJECT_NOT_OWNED"));
    }
}
