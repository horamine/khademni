package com.example.userservice.admin;

import com.example.userservice.entity.Client;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Dossier;
import com.example.userservice.selection.entity.DossierStatus;
import com.example.userservice.selection.entity.Review;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.DossierRepository;
import com.example.userservice.selection.repository.ReviewRepository;
import com.example.userservice.selection.repository.TradeRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.social.entity.Post;
import com.example.userservice.social.entity.PostReport;
import com.example.userservice.social.repository.PostReportRepository;
import com.example.userservice.social.repository.PostRepository;
import com.example.userservice.support.TestUsers;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The live admin dashboard. The H2 database is shared by the tests of the context: figures that
 * other tests also move (signups of the day, funnel) are checked as differences.
 */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class AdminStatsTest {

    @Autowired
    MockMvc mockMvc;
    @Autowired
    JwtService jwtService;
    @Autowired
    UserRepository userRepository;
    @Autowired
    DossierRepository dossierRepository;
    @Autowired
    ReviewRepository reviewRepository;
    @Autowired
    TradeRepository tradeRepository;
    @Autowired
    PostRepository postRepository;
    @Autowired
    PostReportRepository reportRepository;

    @MockitoBean
    ProjectStatsClient projectStats;

    private String admin;
    private Trade trade;

    @BeforeEach
    void setUp() {
        admin = TestUsers.bearer(jwtService, TestUsers.admin(userRepository, "Amine Admin"));
        trade = tradeRepository.findAll().stream().filter(t -> t.getCode() != null).findFirst().orElseThrow();
        when(projectStats.figures(any())).thenReturn(Optional.empty());
    }

    private String stats(String periode) throws Exception {
        return mockMvc.perform(get("/api/admin/stats").param("periode", periode).header("Authorization", admin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private static long number(String json, String path) {
        return ((Number) JsonPath.read(json, path)).longValue();
    }

    private Dossier dossier(User freelancer, DossierStatus status, LocalDateTime submittedAt) {
        Dossier d = new Dossier();
        d.setFreelancerId(freelancer.getId());
        d.setPromotionId(900L);
        d.setTradeId(trade.getId());
        d.setStatus(status);
        d.setSubmittedAt(submittedAt);
        if (status.isDecided()) d.setDecidedAt(submittedAt.plusHours(1));
        return dossierRepository.save(d);
    }

    @Test
    void countsTheSignupsOfTheDayAndFollowsTheFreelancesThroughTheFunnel() throws Exception {
        String before = stats("7j");

        Freelancer yasmine = TestUsers.freelancer(userRepository, "Yasmine Trabelsi");
        Freelancer aziz = TestUsers.freelancer(userRepository, "Aziz Khelifi");
        TestUsers.freelancer(userRepository, "Nour Hammami");
        TestUsers.client(userRepository, "Sami", "Zitouna Oils");
        dossier(yasmine, DossierStatus.ADMIS, LocalDateTime.now().minusHours(2));
        dossier(aziz, DossierStatus.BROUILLON, null);

        String after = stats("7j");
        assertThat(number(after, "$.tiles.freelancersToday") - number(before, "$.tiles.freelancersToday")).isEqualTo(3);
        assertThat(number(after, "$.tiles.companiesToday") - number(before, "$.tiles.companiesToday")).isEqualTo(1);
        assertThat(number(after, "$.funnel.signedUp") - number(before, "$.funnel.signedUp")).isEqualTo(3);
        assertThat(number(after, "$.funnel.dossierStarted") - number(before, "$.funnel.dossierStarted")).isEqualTo(2);
        assertThat(number(after, "$.funnel.deposited") - number(before, "$.funnel.deposited")).isEqualTo(1);
        assertThat(number(after, "$.funnel.admitted") - number(before, "$.funnel.admitted")).isEqualTo(1);

        // One point a day, today last
        List<Integer> freelancersPerDay = JsonPath.read(after, "$.signups[*].freelancers");
        assertThat(freelancersPerDay).hasSize(7);
        assertThat(JsonPath.<List<Integer>>read(stats("30j"), "$.signups[*].freelancers")).hasSize(30);
        assertThat(JsonPath.<List<Integer>>read(stats("6m"), "$.signups[*].freelancers").size()).isBetween(181, 184);

        // The latest events name the people
        mockMvc.perform(get("/api/admin/stats").header("Authorization", admin))
                .andExpect(jsonPath("$.periode").value("7j"))
                .andExpect(jsonPath("$.events.length()").value(org.hamcrest.Matchers.lessThanOrEqualTo(20)))
                .andExpect(jsonPath("$.events[?(@.type == 'SIGNUP_COMPANY')].name").value(hasItem("Zitouna Oils")))
                .andExpect(jsonPath("$.events[?(@.type == 'MEMBER_ADMITTED')].name").value(hasItem("Yasmine Trabelsi")));
    }

    @Test
    void putsLateDossiersLateExaminationsAndReportedPostsInTheAlerts() throws Exception {
        Freelancer candidate = TestUsers.freelancer(userRepository, "Rania Late");
        Freelancer examiner = TestUsers.freelancer(userRepository, "Mehdi Examinateur");
        Dossier late = dossier(candidate, DossierStatus.EN_EXAMEN, LocalDateTime.now().minusHours(72));
        Review review = new Review();
        review.setDossierId(late.getId());
        review.setExaminerId(examiner.getId());
        review.setAssignedAt(LocalDateTime.now().minusHours(60));
        reviewRepository.save(review);
        dossier(TestUsers.freelancer(userRepository, "Ines Fresh"), DossierStatus.DEPOSE, LocalDateTime.now().minusHours(3));

        Post post = new Post();
        post.setAuthorId(candidate.getId());
        post.setContent("Une publication que deux membres ont signalée.");
        post = postRepository.save(post);
        reportRepository.save(new PostReport(post.getId(), examiner.getId()));
        reportRepository.save(new PostReport(post.getId(), TestUsers.freelancer(userRepository, "Autre").getId()));

        String json = stats("7j");
        assertThat(number(json, "$.tiles.dossiersToExamine")).isGreaterThanOrEqualTo(2);
        assertThat(number(json, "$.tiles.dossiersOver48h")).isGreaterThanOrEqualTo(1);
        assertThat(JsonPath.<List<String>>read(json, "$.alerts.lateDossiers[*].candidate"))
                .contains("Rania Late").doesNotContain("Ines Fresh");
        assertThat(JsonPath.<List<String>>read(json, "$.alerts.lateExaminations[*].examiner")).contains("Mehdi Examinateur");
        assertThat(JsonPath.<List<Integer>>read(json, "$.alerts.reportedPosts[?(@.postId == " + post.getId() + ")].reports"))
                .containsExactly(2);

        // « Garder »: the reports go, the publication stays
        mockMvc.perform(delete("/api/admin/reported-posts/" + post.getId()).header("Authorization", admin))
                .andExpect(status().isNoContent());
        assertThat(postRepository.existsById(post.getId())).isTrue();
        assertThat(JsonPath.<List<Integer>>read(stats("7j"), "$.alerts.reportedPosts[?(@.postId == " + post.getId() + ")]"))
                .isEmpty();
    }

    @Test
    void addsTheFiguresOfProjectServiceWithTheNamesOfTheMetiersAndCompanies() throws Exception {
        Client company = TestUsers.client(userRepository, "Sami", "Djerba Digital");
        OffsetDateTime at = OffsetDateTime.now(ZoneOffset.ofHours(1)).plusHours(3); // newest of all, whatever the zone of the test JVM
        when(projectStats.figures(any())).thenReturn(Optional.of(new ProjectFigures(4, 12, 3, 18400,
                List.of(new ProjectFigures.TradeCount(trade.getCode(), 5), new ProjectFigures.TradeCount(null, 1)),
                List.of(new ProjectFigures.Event("PROJECT_PUBLISHED", at, company.getId(), 31L, "Vidéo des oliviers")))));

        mockMvc.perform(get("/api/admin/stats").param("periode", "30j").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.projectsAvailable").value(true))
                .andExpect(jsonPath("$.tiles.connectedNow").value(4))
                .andExpect(jsonPath("$.tiles.openProjects").value(12))
                .andExpect(jsonPath("$.tiles.contractsInProgress").value(3))
                .andExpect(jsonPath("$.tiles.protectedAmount").value(18400))
                .andExpect(jsonPath("$.projectsByTrade[0].code").value(trade.getCode()))
                .andExpect(jsonPath("$.projectsByTrade[0].nameFr").value(trade.getNameFr()))
                .andExpect(jsonPath("$.projectsByTrade[0].count").value(5))
                .andExpect(jsonPath("$.events[?(@.type == 'PROJECT_PUBLISHED')].name").value(hasItem("Djerba Digital")))
                .andExpect(jsonPath("$.events[?(@.type == 'PROJECT_PUBLISHED')].detail").value(hasItem("Vidéo des oliviers")));
    }

    @Test
    void withoutProjectServiceTheRestIsStillThere() throws Exception {
        mockMvc.perform(get("/api/admin/stats").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.projectsAvailable").value(false))
                .andExpect(jsonPath("$.tiles.connectedNow").doesNotExist())
                .andExpect(jsonPath("$.tiles.openProjects").doesNotExist())
                .andExpect(jsonPath("$.tiles.protectedAmount").doesNotExist())
                .andExpect(jsonPath("$.tiles.admittedMembers").isNumber())
                .andExpect(jsonPath("$.projectsByTrade").isEmpty());
    }

    @Test
    void onlyAdminsSeeTheDashboard() throws Exception {
        String freelancer = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Curieuse"));
        String client = TestUsers.bearer(jwtService, TestUsers.client(userRepository, "Curieux", "Curieux SARL"));
        mockMvc.perform(get("/api/admin/stats").header("Authorization", freelancer)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/stats").header("Authorization", client)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/stats")).andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/admin/reported-posts/1").header("Authorization", freelancer))
                .andExpect(status().isForbidden());
    }

    @Test
    void refusesAnUnknownPeriod() throws Exception {
        mockMvc.perform(get("/api/admin/stats").param("periode", "1an").header("Authorization", admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PERIOD_INVALID"));
    }
}
