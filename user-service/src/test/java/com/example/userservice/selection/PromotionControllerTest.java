package com.example.userservice.selection;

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

import java.time.LocalDate;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class PromotionControllerTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private ApplicationContext context;

    private SelectionData data;
    private String admin;
    private long frontId;
    private final LocalDate today = LocalDate.now();

    @BeforeEach
    void setUp() {
        data = new SelectionData(context);
        data.reset();
        admin = TestUsers.bearer(jwtService, TestUsers.admin(userRepository, "Admin"));
        frontId = data.trade("FRONTEND_DEV").getId();
    }

    private ResultActions create(String token, String name, LocalDate opensOn, LocalDate closesOn, String places)
            throws Exception {
        return mockMvc.perform(post("/api/selection/promotions").header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"" + name + "\",\"opensOn\":\"" + opensOn + "\",\"closesOn\":\"" + closesOn
                        + "\",\"places\":" + places + "}"));
    }

    @Test
    void onlyOnePromotionIsOpenAtATime() throws Exception {
        mockMvc.perform(get("/api/selection/promotions/current"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NO_OPEN_PROMOTION"));

        create(admin, "Djerba", today.minusDays(1), today.plusDays(30), "{\"" + frontId + "\":10}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(true))
                .andExpect(jsonPath("$.places[0].tradeId").value(frontId))
                .andExpect(jsonPath("$.places[0].places").value(10));

        create(admin, "Carthage", today.plusDays(10), today.plusDays(60), "{\"" + frontId + "\":5}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PROMOTION_PERIOD_OVERLAP"));

        create(admin, "Tabarka", today.minusDays(120), today.minusDays(60), "{\"" + frontId + "\":5}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(false));

        mockMvc.perform(get("/api/selection/promotions/current"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Djerba"));
        mockMvc.perform(get("/api/selection/promotions"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("Djerba"));
    }

    @Test
    void datesPlacesAndRightsAreChecked() throws Exception {
        create(admin, "Kerkennah", today.plusDays(10), today, "{\"" + frontId + "\":5}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PROMOTION_DATES_INVALID"));
        create(admin, "Kerkennah", today, today.plusDays(10), "{\"" + frontId + "\":0}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PROMOTION_PLACES_INVALID"));
        create(admin, "Kerkennah", today, today.plusDays(10), "{\"999999\":5}")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRADE_NOT_FOUND"));
        String freelancer = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Sami"));
        create(freelancer, "Kerkennah", today, today.plusDays(10), "{\"" + frontId + "\":5}")
                .andExpect(status().isForbidden());
    }
}
