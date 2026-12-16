package com.example.userservice.selection;

import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.TradeRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.lessThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class StandardControllerTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private TradeRepository tradeRepository;
    @Autowired
    private JwtService jwtService;

    private static final List<String> STARTING_TRADES =
            List.of("FRONTEND_DEV", "UI_DESIGNER", "WEB_WRITER", "VIDEO_EDITOR", "COMMUNITY_MANAGER");

    @Test
    void everyStartingTradeHasFourOrFiveCriteriaReadableWithoutAccount() throws Exception {
        // Only the métiers of the seeder: other tests add their own, without criteria,
        // and the order of the test classes is not fixed.
        for (String code : STARTING_TRADES) {
            Trade trade = tradeRepository.findAll().stream()
                    .filter(t -> t.getCode().equals(code)).findFirst().orElseThrow();
            mockMvc.perform(get("/api/selection/trades/" + trade.getId() + "/standard"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.trade.code").value(trade.getCode()))
                    .andExpect(jsonPath("$.criteria.length()").value(greaterThanOrEqualTo(4)))
                    .andExpect(jsonPath("$.criteria.length()").value(lessThanOrEqualTo(5)))
                    .andExpect(jsonPath("$.criteria[0].position").value(1))
                    .andExpect(jsonPath("$.criteria[0].titleFr").isNotEmpty())
                    .andExpect(jsonPath("$.criteria[0].titleAr").isNotEmpty())
                    .andExpect(jsonPath("$.criteria[0].descriptionFr").isNotEmpty())
                    .andExpect(jsonPath("$.criteria[0].proofType").isNotEmpty());
        }
    }

    @Test
    void theAdminManagesTheCriteriaOfATrade() throws Exception {
        Trade trade = new Trade();
        trade.setCode("T" + UUID.randomUUID().toString().replace("-", "").substring(0, 20).toUpperCase());
        trade.setNameFr("Traducteur");
        trade.setNameAr("مترجم");
        trade = tradeRepository.save(trade);
        String admin = TestUsers.bearer(jwtService, TestUsers.admin(userRepository, "Admin"));
        String freelancer = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Sami"));
        String url = "/api/selection/trades/" + trade.getId() + "/criteria";
        String body = """
                {"titleFr":"Une traduction relue","titleAr":"ترجمة مراجعة",
                 "descriptionFr":"Un texte traduit de l'arabe vers le français.","proofType":"TEXT"}
                """;

        mockMvc.perform(post(url).header("Authorization", freelancer).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mockMvc.perform(post(url).header("Authorization", admin).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.position").value(1));
        String second = mockMvc.perform(post(url).header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("TEXT", "LINK")))
                .andExpect(jsonPath("$.position").value(2))
                .andReturn().getResponse().getContentAsString();
        long secondId = Long.parseLong(second.replaceAll(".*\"id\":([0-9]+).*", "$1"));

        mockMvc.perform(post(url).header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titleFr\":\"x\",\"titleAr\":\"x\",\"proofType\":\"AUDIO\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete(url + "/" + secondId).header("Authorization", admin))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/selection/trades/" + trade.getId() + "/standard"))
                .andExpect(jsonPath("$.criteria.length()").value(1))
                .andExpect(jsonPath("$.criteria[0].proofType").value("TEXT"));
    }
}
