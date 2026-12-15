package com.freelance.projectservice.controller;

import com.freelance.projectservice.repository.ConversationRepository;
import com.freelance.projectservice.repository.MessageRepository;
import com.freelance.projectservice.service.UserNameClient;
import com.jayway.jsonpath.JsonPath;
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

import java.util.Map;

import static com.freelance.projectservice.security.TestTokens.bearer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** « Contacter » / « Envoyer un message »: one direct conversation per pair of members, no project. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class DirectConversationTest {

    static final long COMPANY = 21L;
    static final long YASMINE = 22L;
    static final long AZIZ = 23L;

    @Autowired
    MockMvc mockMvc;
    @Autowired
    ConversationRepository conversationRepository;
    @Autowired
    MessageRepository messageRepository;

    @MockitoBean
    UserNameClient userNameClient;

    @BeforeEach
    void setUp() {
        messageRepository.deleteAll();
        conversationRepository.deleteAll();
        when(userNameClient.namesOf(anyCollection()))
                .thenReturn(Map.of(COMPANY, "Leïla Ben Ali", YASMINE, "Yasmine Trabelsi", AZIZ, "Aziz Khelifi"));
        when(userNameClient.companiesOf(anyCollection())).thenReturn(Map.of(COMPANY, "Zitouna Oils"));
    }

    private long open(long from, String role, long to) throws Exception {
        String body = mockMvc.perform(post("/api/conversations/direct/" + to)
                        .header(HttpHeaders.AUTHORIZATION, bearer(from, role)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.direct").value(true))
                .andExpect(jsonPath("$.projectId").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    @Test
    void bothSidesShareOneConversation() throws Exception {
        long first = open(COMPANY, "CLIENT", YASMINE);
        long again = open(COMPANY, "CLIENT", YASMINE);
        long other = open(YASMINE, "FREELANCER", COMPANY);
        assertThat(again).isEqualTo(first);
        assertThat(other).isEqualTo(first);
        assertThat(conversationRepository.count()).isEqualTo(1);
    }

    @Test
    void namesShowTheCompanyAndThePerson() throws Exception {
        open(YASMINE, "FREELANCER", COMPANY);
        mockMvc.perform(get("/api/conversations").header(HttpHeaders.AUTHORIZATION, bearer(YASMINE, "FREELANCER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].clientId").value(YASMINE))
                .andExpect(jsonPath("$[0].clientName").value("Yasmine Trabelsi"))
                .andExpect(jsonPath("$[0].freelancerName").value("Zitouna Oils"));
    }

    @Test
    void twoFreelancersCanWriteToEachOther() throws Exception {
        long id = open(AZIZ, "FREELANCER", YASMINE);
        mockMvc.perform(post("/api/conversations/" + id + "/messages")
                        .header(HttpHeaders.AUTHORIZATION, bearer(AZIZ, "FREELANCER"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"Bravo pour ton site !\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/conversations").header(HttpHeaders.AUTHORIZATION, bearer(YASMINE, "FREELANCER")))
                .andExpect(jsonPath("$[0].unreadCount").value(1))
                .andExpect(jsonPath("$[0].lastMessagePreview").value("Bravo pour ton site !"));
    }

    @Test
    void anOutsiderCannotReadIt() throws Exception {
        long id = open(AZIZ, "FREELANCER", YASMINE);
        mockMvc.perform(get("/api/conversations/" + id).header(HttpHeaders.AUTHORIZATION, bearer(COMPANY, "CLIENT")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CONVERSATION_NOT_YOURS"));
    }

    @Test
    void notWithOneself() throws Exception {
        mockMvc.perform(post("/api/conversations/direct/" + AZIZ)
                        .header(HttpHeaders.AUTHORIZATION, bearer(AZIZ, "FREELANCER")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("CONVERSATION_WITH_SELF"));
    }

    @Test
    void aVisitorCannotOpenOne() throws Exception {
        mockMvc.perform(post("/api/conversations/direct/" + AZIZ)).andExpect(status().isForbidden());
    }
}
