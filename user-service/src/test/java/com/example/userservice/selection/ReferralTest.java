package com.example.userservice.selection;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.repository.MembershipRepository;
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
class ReferralTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private MembershipRepository membershipRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private ApplicationContext context;

    private SelectionData data;
    private long frontId;
    private Freelancer sponsor;
    private String sponsorToken;

    @BeforeEach
    void setUp() {
        data = new SelectionData(context);
        data.reset();
        frontId = data.trade("FRONTEND_DEV").getId();
        sponsor = data.member("Parrain", frontId);
        sponsorToken = TestUsers.bearer(jwtService, sponsor);
    }

    private String codes() throws Exception {
        return mockMvc.perform(get("/api/selection/referral-codes/mine").header("Authorization", sponsorToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private String code(int index) throws Exception {
        return com.jayway.jsonpath.JsonPath.read(codes(), "$[" + index + "].code");
    }

    private ResultActions redeem(String token, String code) throws Exception {
        return mockMvc.perform(post("/api/selection/referral-codes/redeem").header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"code\":\"" + code + "\"}"));
    }

    @Test
    void aMemberHasThreeCodes() throws Exception {
        mockMvc.perform(get("/api/selection/referral-codes/mine").header("Authorization", sponsorToken))
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].code").value(org.hamcrest.Matchers.matchesPattern("[A-Z2-9]{4}-[A-Z2-9]{4}")))
                .andExpect(jsonPath("$[0].used").value(false));
        // Asking again gives the same 3 codes
        mockMvc.perform(get("/api/selection/referral-codes/mine").header("Authorization", sponsorToken))
                .andExpect(jsonPath("$.length()").value(3));
        String outsider = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Pas membre"));
        mockMvc.perform(get("/api/selection/referral-codes/mine").header("Authorization", outsider))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_A_MEMBER"));
    }

    @Test
    void aCodeIsUsedOnceAndAFreelancerHasOneSponsor() throws Exception {
        String first = code(0);
        String sami = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Sami"));
        String lina = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Lina"));

        redeem(sami, first.toLowerCase().replace("-", " "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sponsored").value(true))
                .andExpect(jsonPath("$.sponsorName").value("Parrain"));
        redeem(lina, first)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REFERRAL_CODE_ALREADY_USED"));
        redeem(sami, code(1))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_SPONSORED"));
        redeem(lina, "ZZZZ-ZZZZ")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("REFERRAL_CODE_INVALID"));
        redeem(sponsorToken, code(2))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_MEMBER"));

        mockMvc.perform(get("/api/selection/referral-codes/mine").header("Authorization", sponsorToken))
                .andExpect(jsonPath("$[0].used").value(true))
                .andExpect(jsonPath("$[0].usedBy").value("Sami"))
                .andExpect(jsonPath("$[1].used").value(false));
    }

    @Test
    void sponsoredIsShownToTheExaminerButAdmitsNobodyAndTheSponsorCannotExamine() throws Exception {
        data.openPromotion("Djerba", Map.of(frontId, 5));
        Freelancer filleul = TestUsers.freelancer(userRepository, "Filleul");
        String filleulToken = TestUsers.bearer(jwtService, filleul);
        redeem(filleulToken, code(0)).andExpect(status().isOk());
        assertThat(membershipRepository.existsByUserId(filleul.getId())).isFalse();
        mockMvc.perform(get("/api/selection/sponsorship/mine").header("Authorization", filleulToken))
                .andExpect(jsonPath("$.sponsored").value(true));

        long dossierId = data.submittedDossier(mockMvc, filleulToken, frontId);
        String admin = TestUsers.bearer(jwtService, TestUsers.admin(userRepository, "Admin"));
        Freelancer other = data.member("Autre membre", frontId);
        Freelancer third = data.member("Troisième membre", frontId);

        mockMvc.perform(put("/api/selection/dossiers/" + dossierId + "/examiners").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content(SelectionData.examiners(sponsor.getId(), other.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EXAMINER_IS_SPONSOR"));
        mockMvc.perform(get("/api/selection/dossiers/" + dossierId + "/eligible-examiners").header("Authorization", admin))
                .andExpect(jsonPath("$[?(@.id == " + sponsor.getId() + ")]").isEmpty());

        mockMvc.perform(put("/api/selection/dossiers/" + dossierId + "/examiners").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content(SelectionData.examiners(other.getId(), third.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EN_EXAMEN"));
        mockMvc.perform(get("/api/selection/dossiers/" + dossierId).header("Authorization", TestUsers.bearer(jwtService, other)))
                .andExpect(jsonPath("$.sponsored").value(true));
    }
}
