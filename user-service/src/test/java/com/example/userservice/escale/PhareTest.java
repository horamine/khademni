package com.example.userservice.escale;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Dossier;
import com.example.userservice.selection.entity.DossierStatus;
import com.example.userservice.selection.repository.DossierRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Point 2: the stage of the journey, which picks « le mot du phare ». */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class PhareTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private DossierRepository dossierRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private ApplicationContext context;

    private EscaleData data;

    @BeforeEach
    void setUp() {
        data = new EscaleData(context);
        data.reset();
        dossierRepository.deleteAll();
    }

    private ResultActions phare(User user) throws Exception {
        return mockMvc.perform(get("/api/escales/phare").header("Authorization", TestUsers.bearer(jwtService, user)))
                .andExpect(status().isOk());
    }

    private void dossier(Freelancer f, DossierStatus status) {
        Dossier d = new Dossier();
        d.setFreelancerId(f.getId());
        d.setPromotionId(1L);
        d.setTradeId(1L);
        d.setStatus(status);
        dossierRepository.save(d);
    }

    @Test
    void aFreelancerBuildingThePortfolioIsOnTheShore() throws Exception {
        Freelancer nour = TestUsers.freelancer(userRepository, "Nour");
        phare(nour).andExpect(jsonPath("$.stage").value("RIVAGE"));
        // A draft is still the shore
        dossier(nour, DossierStatus.BROUILLON);
        phare(nour).andExpect(jsonPath("$.stage").value("RIVAGE"));
    }

    @Test
    void aDepositedOrExaminedDossierIsAtTheLighthouse() throws Exception {
        Freelancer nour = TestUsers.freelancer(userRepository, "Nour");
        dossier(nour, DossierStatus.DEPOSE);
        phare(nour).andExpect(jsonPath("$.stage").value("PHARE"));
        Freelancer karim = TestUsers.freelancer(userRepository, "Karim");
        dossier(karim, DossierStatus.EN_EXAMEN);
        phare(karim).andExpect(jsonPath("$.stage").value("PHARE"));
    }

    @Test
    void afterNotYetTheJourneyGoesBackToTheShore() throws Exception {
        Freelancer karim = TestUsers.freelancer(userRepository, "Karim");
        dossier(karim, DossierStatus.PAS_ENCORE);
        phare(karim).andExpect(jsonPath("$.stage").value("RIVAGE"));
    }

    @Test
    void aMemberIsOnTheIsland() throws Exception {
        phare(data.member("Amel")).andExpect(jsonPath("$.stage").value("ILE"));
    }

    @Test
    void aCompanyHasItsOwnWordAndTheAdminNone() throws Exception {
        phare(TestUsers.client(userRepository, "Rania", "Sfax Digital")).andExpect(jsonPath("$.stage").value("ENTREPRISE"));
        phare(TestUsers.admin(userRepository, "Admin")).andExpect(jsonPath("$.stage").doesNotExist());
    }
}
