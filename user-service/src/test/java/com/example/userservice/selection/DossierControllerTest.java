package com.example.userservice.selection;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Criterion;
import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.entity.ProofType;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class DossierControllerTest {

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
    private long designId;
    private Promotion promotion;
    private String sami;

    @BeforeEach
    void setUp() {
        data = new SelectionData(context);
        data.reset();
        frontId = data.trade("FRONTEND_DEV").getId();
        designId = data.trade("UI_DESIGNER").getId();
        promotion = data.openPromotion("Djerba", Map.of(frontId, 5, designId, 5));
        sami = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Sami"));
    }

    private org.springframework.test.web.servlet.ResultActions open(String token, long tradeId) throws Exception {
        return mockMvc.perform(post("/api/selection/dossiers").header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"tradeId\":" + tradeId + "}"));
    }

    @Test
    void aFreelancerHasOneDossierPerPromotion() throws Exception {
        open(sami, frontId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("BROUILLON"))
                .andExpect(jsonPath("$.promotion.name").value("Djerba"))
                .andExpect(jsonPath("$.trade.code").value("FRONTEND_DEV"))
                .andExpect(jsonPath("$.complete").value(false))
                .andExpect(jsonPath("$.items.length()").value(data.criteria(frontId).size()));

        open(sami, frontId)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DOSSIER_ALREADY_EXISTS"));
        open(sami, designId)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DOSSIER_ALREADY_EXISTS"));

        mockMvc.perform(get("/api/selection/dossiers/mine").header("Authorization", sami))
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void anIncompleteDossierCannotBeSubmitted() throws Exception {
        long id = SelectionData.openDossier(mockMvc, sami, frontId);
        data.fillProofs(mockMvc, sami, id, frontId, 1);

        mockMvc.perform(post("/api/selection/dossiers/" + id + "/submit").header("Authorization", sami))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("DOSSIER_INCOMPLETE"));

        data.fillProofs(mockMvc, sami, id, frontId, 0);
        mockMvc.perform(post("/api/selection/dossiers/" + id + "/submit").header("Authorization", sami))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DEPOSE"))
                .andExpect(jsonPath("$.complete").value(true))
                .andExpect(jsonPath("$.submittedAt").isNotEmpty());

        Criterion first = data.criteria(frontId).get(0);
        mockMvc.perform(put("/api/selection/dossiers/" + id + "/proofs/" + first.getId())
                        .header("Authorization", sami).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"value\":\"https://autre.tn\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DOSSIER_NOT_EDITABLE"));
    }

    @Test
    void aDossierCannotBeSubmittedOnceThePromotionIsClosed() throws Exception {
        long id = SelectionData.openDossier(mockMvc, sami, frontId);
        data.fillProofs(mockMvc, sami, id, frontId, 0);
        data.close(promotion);

        mockMvc.perform(post("/api/selection/dossiers/" + id + "/submit").header("Authorization", sami))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PROMOTION_CLOSED"));
        open(TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Lina")), frontId)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NO_OPEN_PROMOTION"));
    }

    @Test
    void eachProofMatchesTheTypeOfItsCriterion() throws Exception {
        long id = SelectionData.openDossier(mockMvc, sami, frontId);
        Criterion link = data.criteria(frontId).stream().filter(c -> c.getProofType() == ProofType.LINK).findFirst().orElseThrow();
        Criterion file = data.criteria(frontId).stream().filter(c -> c.getProofType() == ProofType.FILE).findFirst().orElseThrow();
        String base = "/api/selection/dossiers/" + id + "/proofs/";

        mockMvc.perform(put(base + link.getId()).header("Authorization", sami).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"value\":\"javascript:alert(1)\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PROOF_VALUE_INVALID"));
        mockMvc.perform(put(base + file.getId()).header("Authorization", sami).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"value\":\"https://exemple.tn\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PROOF_TYPE_MISMATCH"));
        mockMvc.perform(multipart(base + file.getId() + "/file").header("Authorization", sami)
                        .file(new MockMultipartFile("file", "x.txt", "text/plain", "bonjour".getBytes())))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.code").value("PROOF_FILE_TYPE_INVALID"));
        mockMvc.perform(multipart(base + file.getId() + "/file").header("Authorization", sami)
                        .file(new MockMultipartFile("file", "x.pdf", "application/pdf", SelectionData.PDF)))
                .andExpect(status().isOk());

        mockMvc.perform(get(base + file.getId() + "/file").header("Authorization", sami))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));
        String lina = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Lina"));
        mockMvc.perform(get(base + file.getId() + "/file").header("Authorization", lina))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("DOSSIER_NOT_YOURS"));
        mockMvc.perform(get("/api/selection/dossiers/" + id).header("Authorization", lina))
                .andExpect(status().isForbidden());
    }

    @Test
    void onlyFreelancersOpenADossierForATradeOfThePromotion() throws Exception {
        String client = TestUsers.bearer(jwtService, TestUsers.client(userRepository, "Rania", "Sfax Digital"));
        open(client, frontId).andExpect(status().isForbidden());
        long writerId = data.trade("WEB_WRITER").getId();
        open(sami, writerId)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("TRADE_NOT_IN_PROMOTION"));
    }
}
