package com.example.userservice.selection;

import com.example.userservice.config.TunisTime;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.ReferralCodeRepository;
import com.example.userservice.selection.service.MemberNumbers;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDate;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class DecisionTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private MembershipRepository membershipRepository;
    @Autowired
    private ReferralCodeRepository referralCodeRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private ApplicationContext context;

    private SelectionData data;
    private long frontId;
    private Promotion promotion;
    private String admin;
    private Freelancer memberA;
    private Freelancer memberB;

    @BeforeEach
    void setUp() {
        data = new SelectionData(context);
        data.reset();
        frontId = data.trade("FRONTEND_DEV").getId();
        promotion = data.openPromotion("Djerba", Map.of(frontId, 1));
        admin = TestUsers.bearer(jwtService, TestUsers.admin(userRepository, "Admin"));
        memberA = data.member("Membre A", frontId);
        memberB = data.member("Membre B", frontId);
    }

    /** A submitted dossier examined by memberA and memberB. */
    private long examinedDossier(String token, String verdict, String recommendation, int reviews) throws Exception {
        long id = data.submittedDossier(mockMvc, token, frontId);
        mockMvc.perform(put("/api/selection/dossiers/" + id + "/examiners").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content(SelectionData.examiners(memberA.getId(), memberB.getId())))
                .andExpect(status().isOk());
        Freelancer[] examiners = {memberA, memberB};
        for (int i = 0; i < reviews; i++) {
            mockMvc.perform(put("/api/selection/dossiers/" + id + "/review")
                            .header("Authorization", TestUsers.bearer(jwtService, examiners[i]))
                            .contentType(MediaType.APPLICATION_JSON).content(data.review(frontId, verdict, recommendation)))
                    .andExpect(status().isOk());
        }
        return id;
    }

    private ResultActions decide(long id, String decision) throws Exception {
        return mockMvc.perform(put("/api/selection/dossiers/" + id + "/decision").header("Authorization", admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"decision\":\"" + decision + "\",\"comment\":\"Merci pour ton dossier.\"}"));
    }

    @Test
    void admisCreatesAMembershipWithAReadableNumber() throws Exception {
        Freelancer sami = TestUsers.freelancer(userRepository, "Sami");
        long id = examinedDossier(TestUsers.bearer(jwtService, sami), "ATTEINT", "ADMIS", 2);

        decide(id, "ADMIS")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ADMIS"))
                .andExpect(jsonPath("$.decidedAt").isNotEmpty());

        Membership m = membershipRepository.findByUserId(sami.getId()).orElseThrow();
        assertThat(m.getMemberSeq()).isNotNull();
        assertThat(m.getMemberNumber())
                .isEqualTo(MemberNumbers.format(TunisTime.today().getYear(), m.getMemberSeq()));
        assertThat(m.getTradeId()).isEqualTo(frontId);
        assertThat(m.getPromotionId()).isEqualTo(promotion.getId());
        assertThat(m.getAdmittedOn()).isEqualTo(TunisTime.today());
        assertThat(m.isFounder()).isFalse();
        assertThat(referralCodeRepository.countBySponsorId(sami.getId())).isEqualTo(3);
        mockMvc.perform(get("/api/selection/promotions/" + promotion.getId()))
                .andExpect(jsonPath("$.places[0].admitted").value(1));
    }

    @Test
    void placesAreLimited() throws Exception {
        long first = examinedDossier(TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Sami")),
                "ATTEINT", "ADMIS", 2);
        Freelancer lina = TestUsers.freelancer(userRepository, "Lina");
        long second = examinedDossier(TestUsers.bearer(jwtService, lina), "ATTEINT", "ADMIS", 2);

        decide(first, "ADMIS").andExpect(status().isOk());
        decide(second, "ADMIS")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PROMOTION_FULL"));
        assertThat(membershipRepository.existsByUserId(lina.getId())).isFalse();
        decide(second, "PAS_ENCORE").andExpect(status().isOk());
    }

    @Test
    void theDecisionWaitsForBothReviews() throws Exception {
        long id = examinedDossier(TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Sami")),
                "ATTEINT", "ADMIS", 1);
        decide(id, "ADMIS")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REVIEWS_PENDING"));
    }

    @Test
    void pasEncoreShowsTheCommentsPerCriterionAndOpensTheNextPromotion() throws Exception {
        String sami = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Sami"));
        long id = examinedDossier(sami, "PAS_ENCORE", "PAS_ENCORE", 2);

        // Before the decision, the freelancer sees no opinion
        mockMvc.perform(get("/api/selection/dossiers/" + id).header("Authorization", sami))
                .andExpect(jsonPath("$.items[0].feedback").doesNotExist());

        decide(id, "PAS_ENCORE").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAS_ENCORE"));

        mockMvc.perform(get("/api/selection/dossiers/" + id).header("Authorization", sami))
                .andExpect(jsonPath("$.decisionComment").value("Merci pour ton dossier."))
                .andExpect(jsonPath("$.items[0].feedback.length()").value(2))
                .andExpect(jsonPath("$.items[0].feedback[0].verdict").value("PAS_ENCORE"))
                .andExpect(jsonPath("$.items[0].feedback[0].comment").isNotEmpty())
                .andExpect(jsonPath("$.reviews").doesNotExist());

        // Same promotion: still one dossier; next promotion: a new one
        mockMvc.perform(post("/api/selection/dossiers").header("Authorization", sami)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"tradeId\":" + frontId + "}"))
                .andExpect(jsonPath("$.code").value("DOSSIER_ALREADY_EXISTS"));
        data.close(promotion);
        data.promotion("Carthage", LocalDate.now(), LocalDate.now().plusDays(30), Map.of(frontId, 3));
        mockMvc.perform(post("/api/selection/dossiers").header("Authorization", sami)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"tradeId\":" + frontId + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.promotion.name").value("Carthage"));
    }

    @Test
    void aMemberDoesNotApplyAgain() throws Exception {
        mockMvc.perform(post("/api/selection/dossiers").header("Authorization", TestUsers.bearer(jwtService, memberA))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"tradeId\":" + frontId + "}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_MEMBER"));
    }
}
