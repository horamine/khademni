package com.example.userservice.selection;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.service.NotificationSender;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Dossier received, in examination, decision: each one notifies the freelancer with the link of the dossier. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class AdmissionNotificationsTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private ApplicationContext context;
    @MockitoBean
    private NotificationSender sender;

    private SelectionData data;
    private long frontId;

    @BeforeEach
    void setUp() {
        data = new SelectionData(context);
        data.reset();
        frontId = data.trade("FRONTEND_DEV").getId();
        data.openPromotion("Djerba", Map.of(frontId, 5));
    }

    @Test
    void theFreelancerIsNotifiedAtEachStep() throws Exception {
        Freelancer sami = TestUsers.freelancer(userRepository, "Sami");
        String token = TestUsers.bearer(jwtService, sami);
        long id = SelectionData.openDossier(mockMvc, token, frontId);
        String link = "/freelancer/selection/dossiers/" + id;

        // A refused deposit sends nothing
        mockMvc.perform(post("/api/selection/dossiers/" + id + "/submit").header("Authorization", token))
                .andExpect(status().isBadRequest());
        verify(sender, never()).send(anyLong(), anyString(), anyString(), any());

        data.fillProofs(mockMvc, token, id, frontId, 0);
        mockMvc.perform(post("/api/selection/dossiers/" + id + "/submit").header("Authorization", token))
                .andExpect(status().isOk());
        verify(sender).send(sami.getId(), "ADMISSION_RECEIVED", link, "Djerba");

        Freelancer a = data.member("Membre A", frontId);
        Freelancer b = data.member("Membre B", frontId);
        String admin = TestUsers.bearer(jwtService, TestUsers.admin(userRepository, "Admin"));
        mockMvc.perform(put("/api/selection/dossiers/" + id + "/examiners").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content(SelectionData.examiners(a.getId(), b.getId())))
                .andExpect(status().isOk());
        verify(sender).send(sami.getId(), "ADMISSION_IN_REVIEW", link, "Djerba");

        for (Freelancer examiner : new Freelancer[]{a, b}) {
            mockMvc.perform(put("/api/selection/dossiers/" + id + "/review")
                            .header("Authorization", TestUsers.bearer(jwtService, examiner))
                            .contentType(MediaType.APPLICATION_JSON).content(data.review(frontId, "ATTEINT", "ADMIS")))
                    .andExpect(status().isOk());
        }
        mockMvc.perform(put("/api/selection/dossiers/" + id + "/decision").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"decision\":\"ADMIS\"}"))
                .andExpect(status().isOk());
        verify(sender).send(sami.getId(), "ADMISSION_ADMITTED", link, "Djerba");
    }
}
