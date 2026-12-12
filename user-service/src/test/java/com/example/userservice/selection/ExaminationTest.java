package com.example.userservice.selection;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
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

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class ExaminationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private ApplicationContext context;

    private SelectionData data;
    private long frontId;
    private String admin;
    private Freelancer candidate;
    private String candidateToken;
    private long dossierId;
    private Freelancer memberA;
    private Freelancer memberB;

    @BeforeEach
    void setUp() throws Exception {
        data = new SelectionData(context);
        data.reset();
        frontId = data.trade("FRONTEND_DEV").getId();
        data.openPromotion("Djerba", Map.of(frontId, 5));
        admin = TestUsers.bearer(jwtService, TestUsers.admin(userRepository, "Admin"));
        candidate = TestUsers.freelancer(userRepository, "Candidat");
        candidateToken = TestUsers.bearer(jwtService, candidate);
        dossierId = data.submittedDossier(mockMvc, candidateToken, frontId);
        memberA = data.member("Membre A", frontId);
        memberB = data.member("Membre B", frontId);
    }

    private ResultActions assign(long a, long b) throws Exception {
        return mockMvc.perform(put("/api/selection/dossiers/" + dossierId + "/examiners").header("Authorization", admin)
                .contentType(MediaType.APPLICATION_JSON).content(SelectionData.examiners(a, b)));
    }

    private ResultActions review(User examiner, String body) throws Exception {
        return mockMvc.perform(put("/api/selection/dossiers/" + dossierId + "/review")
                .header("Authorization", TestUsers.bearer(jwtService, examiner))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void twoAdmittedMembersOfTheTradeExamineTheDossier() throws Exception {
        assign(memberA.getId(), memberB.getId())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EN_EXAMEN"))
                .andExpect(jsonPath("$.reviews.length()").value(2));

        review(memberA, data.review(frontId, "ATTEINT", "ADMIS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reviews.length()").value(1))
                .andExpect(jsonPath("$.reviews[0].recommendation").value("ADMIS"))
                .andExpect(jsonPath("$.reviews[0].opinions[0].verdict").value("ATTEINT"));

        // The second examiner sees the dossier but not the first review
        mockMvc.perform(get("/api/selection/dossiers/" + dossierId).header("Authorization", TestUsers.bearer(jwtService, memberB)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(data.criteria(frontId).size()))
                .andExpect(jsonPath("$.reviews.length()").value(1))
                .andExpect(jsonPath("$.reviews[0].submittedAt").doesNotExist());
        mockMvc.perform(get("/api/selection/examinations/mine").header("Authorization", TestUsers.bearer(jwtService, memberB)))
                .andExpect(jsonPath("$.length()").value(1));
        // The candidate does not see who examines
        mockMvc.perform(get("/api/selection/dossiers/" + dossierId).header("Authorization", candidateToken))
                .andExpect(jsonPath("$.reviews").doesNotExist());

        // Once a review is sent, the examiners are fixed
        assign(memberA.getId(), TestUsers.admin(userRepository, "Admin 2").getId())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EXAMINERS_LOCKED"));
    }

    @Test
    void aCandidateCannotExamineTheirOwnDossier() throws Exception {
        assign(candidate.getId(), memberA.getId())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EXAMINER_OWN_DOSSIER"));
        mockMvc.perform(get("/api/selection/dossiers/" + dossierId + "/eligible-examiners").header("Authorization", admin))
                .andExpect(jsonPath("$[*].id", hasItem(memberA.getId().intValue())))
                .andExpect(jsonPath("$[*].id", not(hasItem(candidate.getId().intValue()))));
    }

    @Test
    void examinersAreMembersOfTheSameTradeOrAdmins() throws Exception {
        Freelancer designer = data.member("Designer", data.trade("UI_DESIGNER").getId());
        Freelancer founder = data.member("Fondateur", null);
        Freelancer outsider = TestUsers.freelancer(userRepository, "Pas membre");
        User otherAdmin = TestUsers.admin(userRepository, "Admin 2");

        for (Freelancer wrong : new Freelancer[]{designer, founder, outsider}) {
            assign(memberA.getId(), wrong.getId())
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("EXAMINER_NOT_ELIGIBLE"));
        }
        assign(memberA.getId(), memberA.getId())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EXAMINERS_COUNT_INVALID"));
        assign(memberA.getId(), otherAdmin.getId()).andExpect(status().isOk());
    }

    @Test
    void aReviewCoversEveryCriterionAndOnlyAssignedExaminersSendOne() throws Exception {
        assign(memberA.getId(), memberB.getId()).andExpect(status().isOk());
        String full = data.review(frontId, "PAS_ENCORE", "PAS_ENCORE");
        String partial = full.replaceFirst("\\{\"criterionId\":[0-9]+,\"verdict\":\"PAS_ENCORE\",\"comment\":\"Avis sur [0-9]+\"},", "");

        review(memberA, partial)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("REVIEW_INCOMPLETE"));
        review(data.member("Autre membre", frontId), full)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_ASSIGNED_EXAMINER"));
        review(memberA, full).andExpect(status().isOk());
    }
}
