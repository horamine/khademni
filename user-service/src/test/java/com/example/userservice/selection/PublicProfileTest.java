package com.example.userservice.selection;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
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

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class PublicProfileTest {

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

    @BeforeEach
    void setUp() {
        data = new SelectionData(context);
        data.reset();
    }

    @Test
    void theProfileOfAnAdmittedMemberIsPublicWithTradePromotionAndNumber() throws Exception {
        long frontId = data.trade("FRONTEND_DEV").getId();
        Promotion djerba = data.openPromotion("Djerba", Map.of(frontId, 5));
        Freelancer yasmine = data.member("Yasmine", frontId);
        Membership m = membershipRepository.findByUserId(yasmine.getId()).orElseThrow();
        m.setPromotionId(djerba.getId());
        m.setMemberNumber("KH-2026-0042");
        membershipRepository.save(m);

        mockMvc.perform(get("/api/freelancers/" + yasmine.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Yasmine"))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.membership.memberNumber").value("KH-2026-0042"))
                .andExpect(jsonPath("$.membership.trade.nameFr").value("Développeur front-end"))
                .andExpect(jsonPath("$.membership.trade.nameAr").value("مطوّر واجهات أمامية"))
                .andExpect(jsonPath("$.membership.promotion.name").value("Djerba"));
        mockMvc.perform(get("/api/freelancers/" + yasmine.getId() + "/realisations")).andExpect(status().isOk());

        // The email is never removed from the account itself, and signed-in users still see it
        assertThat(userRepository.findById(yasmine.getId()).orElseThrow().getEmail()).isEqualTo(yasmine.getEmail());
        String client = TestUsers.bearer(jwtService, TestUsers.client(userRepository, "Rania", "Sfax Digital"));
        mockMvc.perform(get("/api/freelancers/" + yasmine.getId()).header("Authorization", client))
                .andExpect(jsonPath("$.email").value(yasmine.getEmail()));
    }

    @Test
    void aNonMemberHasNoMembershipAndTheCvStaysForCompanies() throws Exception {
        Freelancer sami = TestUsers.freelancer(userRepository, "Sami");
        mockMvc.perform(get("/api/freelancers/" + sami.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.membership").doesNotExist());
        mockMvc.perform(get("/api/freelancers/" + sami.getId() + "/cv")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/freelancers/" + sami.getId() + "/completion")).andExpect(status().isForbidden());
    }
}
