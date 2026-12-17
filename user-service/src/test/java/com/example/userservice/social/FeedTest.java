package com.example.userservice.social;

import com.example.userservice.entity.Client;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.social.repository.PostReportRepository;
import com.example.userservice.support.TestUsers;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The feed: visitors read it, signed-in people publish, like, comment and report; no figure is sent. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class FeedTest {

    @Autowired
    MockMvc mockMvc;
    @Autowired
    UserRepository userRepository;
    @Autowired
    JwtService jwtService;
    @Autowired
    PostReportRepository reportRepository;
    @Autowired
    ApplicationContext context;

    Freelancer aziz;
    String azizToken;
    Client company;
    String companyToken;

    @BeforeEach
    void setUp() {
        SocialData data = new SocialData(context);
        data.reset();
        aziz = data.member("Aziz Khelifi", null);
        aziz.setJobTitle("Ingénieur IA");
        userRepository.save(aziz);
        azizToken = TestUsers.bearer(jwtService, aziz);
        company = TestUsers.client(userRepository, "Leila Ben Ali", "Zitouna Oils");
        companyToken = TestUsers.bearer(jwtService, company);
    }

    private long publish(String token, String text) throws Exception {
        String body = mockMvc.perform(post("/api/feed").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"" + text + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mine").value(true))
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    @Test
    void theFollowingTabShowsOnlyThePeopleTheReaderFollows() throws Exception {
        Freelancer yasmine = new SocialData(context).member("Yasmine Trabelsi", null);
        String yasmineToken = TestUsers.bearer(jwtService, yasmine);
        publish(azizToken, "Un assistant IA livré à Sfax.");
        publish(yasmineToken, "Boutique en ligne pour Zitouna Oils.");

        // Nobody followed yet, and a visitor: an empty tab, not the whole feed
        mockMvc.perform(get("/api/feed?following=true").header("Authorization", companyToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0))
                .andExpect(jsonPath("$.hasMore").value(false));
        mockMvc.perform(get("/api/feed?following=true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0));

        mockMvc.perform(put("/api/follows/" + yasmine.getId()).header("Authorization", companyToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/feed?following=true").header("Authorization", companyToken))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].author.name").value("Yasmine Trabelsi"));
        // The « Pour toi » tab keeps everybody
        mockMvc.perform(get("/api/feed").header("Authorization", companyToken))
                .andExpect(jsonPath("$.items.length()").value(2));
    }

    @Test
    void aVisitorReadsTheFeedButCannotWrite() throws Exception {
        publish(azizToken, "J'ai livré un assistant IA pour une boutique de Sfax.");
        mockMvc.perform(get("/api/feed"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].author.name").value("Aziz Khelifi"))
                .andExpect(jsonPath("$.items[0].author.headline").value("Ingénieur IA"))
                .andExpect(jsonPath("$.items[0].author.memberSince").value("2026-06-01"))
                .andExpect(jsonPath("$.items[0].liked").value(false))
                .andExpect(jsonPath("$.items[0].mine").value(false));
        mockMvc.perform(post("/api/feed").contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"Salut\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/feed/1/like")).andExpect(status().isForbidden());
        mockMvc.perform(put("/api/follows/" + aziz.getId())).andExpect(status().isForbidden());
    }

    @Test
    void theFeedSendsNoFigure() throws Exception {
        long id = publish(azizToken, "Nouvelle mission terminée.");
        mockMvc.perform(put("/api/feed/" + id + "/like").header("Authorization", companyToken))
                .andExpect(jsonPath("$.liked").value(true));
        mockMvc.perform(get("/api/feed").header("Authorization", companyToken))
                .andExpect(jsonPath("$.items[0].liked").value(true))
                .andExpect(content().string(not(containsString("Count"))))
                .andExpect(content().string(not(containsString("count"))))
                .andExpect(jsonPath("$.items[0].likes").doesNotExist());
    }

    @Test
    void likeTwiceStaysOneLikeAndUnlikeRemovesIt() throws Exception {
        long id = publish(azizToken, "Bonjour Khademni");
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(put("/api/feed/" + id + "/like").header("Authorization", companyToken))
                    .andExpect(status().isOk());
        }
        mockMvc.perform(delete("/api/feed/" + id + "/like").header("Authorization", companyToken))
                .andExpect(jsonPath("$.liked").value(false));
        mockMvc.perform(get("/api/feed").header("Authorization", companyToken))
                .andExpect(jsonPath("$.items[0].liked").value(false));
    }

    @Test
    void commentsShowTheLastThreeThenAll() throws Exception {
        long id = publish(azizToken, "Qui a un avis sur mon assistant ?");
        for (int i = 1; i <= 4; i++) {
            mockMvc.perform(post("/api/feed/" + id + "/comments").header("Authorization", companyToken)
                            .contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"Avis " + i + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.mine").value(true));
        }
        mockMvc.perform(get("/api/feed"))
                .andExpect(jsonPath("$.items[0].comments.length()").value(3))
                .andExpect(jsonPath("$.items[0].comments[0].content").value("Avis 2"))
                .andExpect(jsonPath("$.items[0].moreComments").value(true));
        mockMvc.perform(get("/api/feed/" + id + "/comments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].author.headline").value("Zitouna Oils"));
    }

    @Test
    void onlyTheAuthorOrAnAdminDeletes() throws Exception {
        long id = publish(azizToken, "À supprimer");
        mockMvc.perform(delete("/api/feed/" + id).header("Authorization", companyToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("POST_NOT_YOURS"));
        User admin = TestUsers.admin(userRepository, "Admin Feed");
        mockMvc.perform(post("/api/feed/" + id + "/comments").header("Authorization", companyToken)
                .contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"Un commentaire\"}"));
        mockMvc.perform(delete("/api/feed/" + id).header("Authorization", TestUsers.bearer(jwtService, admin)))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/feed")).andExpect(jsonPath("$.items.length()").value(0));
    }

    @Test
    void aReportIsKeptOncePerPerson() throws Exception {
        long id = publish(azizToken, "Publication douteuse");
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/api/feed/" + id + "/report").header("Authorization", companyToken))
                    .andExpect(status().isNoContent());
        }
        // Reporting one's own publication does nothing
        mockMvc.perform(post("/api/feed/" + id + "/report").header("Authorization", azizToken))
                .andExpect(status().isNoContent());
        assertThat(reportRepository.count()).isEqualTo(1);
    }

    @Test
    void tooLongOrEmptyIsRefused() throws Exception {
        mockMvc.perform(post("/api/feed").header("Authorization", azizToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"" + "a".repeat(2001) + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("POST_TOO_LONG"));
        mockMvc.perform(post("/api/feed").header("Authorization", azizToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"   \"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/feed/999999/comments").header("Authorization", azizToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"Bonjour\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("POST_NOT_FOUND"));
    }

    @Test
    void pagesGoBackInTime() throws Exception {
        for (int i = 1; i <= 3; i++) {
            publish(azizToken, "Publication " + i);
        }
        String first = mockMvc.perform(get("/api/feed?size=2"))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].content").value("Publication 3"))
                .andExpect(jsonPath("$.hasMore").value(true))
                .andReturn().getResponse().getContentAsString();
        long last = ((Number) JsonPath.read(first, "$.items[1].id")).longValue();
        mockMvc.perform(get("/api/feed?size=2&before=" + last))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].content").value("Publication 1"))
                .andExpect(jsonPath("$.hasMore").value(false));
    }
}
