package com.example.userservice.selection;

import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class TradeControllerTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;

    private String adminToken;
    private String freelancerToken;

    @BeforeEach
    void setUp() {
        adminToken = TestUsers.bearer(jwtService, TestUsers.admin(userRepository, "Admin"));
        freelancerToken = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Sami"));
    }

    @Test
    void theFiveStartingTradesArePublicInFrenchAndArabic() throws Exception {
        mockMvc.perform(get("/api/selection/trades"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.code == 'FRONTEND_DEV')].nameFr").value("Développeur front-end"))
                .andExpect(jsonPath("$[?(@.code == 'FRONTEND_DEV')].nameAr").value("مطوّر واجهات أمامية"))
                .andExpect(jsonPath("$[?(@.code == 'UI_DESIGNER')]").exists())
                .andExpect(jsonPath("$[?(@.code == 'WEB_WRITER')]").exists())
                .andExpect(jsonPath("$[?(@.code == 'VIDEO_EDITOR')]").exists())
                .andExpect(jsonPath("$[?(@.code == 'COMMUNITY_MANAGER')]").exists());
    }

    @Test
    void onlyTheAdminCreatesAndDeactivatesATrade() throws Exception {
        String code = "PHOTO_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase().replace('-', '_');
        String body = "{\"code\":\"" + code + "\",\"nameFr\":\"Photographe\",\"nameAr\":\"مصوّر\"}";

        mockMvc.perform(post("/api/selection/trades").header("Authorization", freelancerToken)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/selection/trades").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());

        String created = mockMvc.perform(post("/api/selection/trades").header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(true))
                .andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(created.replaceAll(".*\"id\":([0-9]+).*", "$1"));

        mockMvc.perform(post("/api/selection/trades").header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TRADE_CODE_USED"));

        mockMvc.perform(put("/api/selection/trades/" + id).header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"" + code + "\",\"nameFr\":\"Photographe\",\"nameAr\":\"مصوّر\",\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(get("/api/selection/trades"))
                .andExpect(jsonPath("$[?(@.code == '" + code + "')]").isEmpty());
        mockMvc.perform(get("/api/selection/trades").header("Authorization", adminToken))
                .andExpect(jsonPath("$[?(@.code == '" + code + "')]").exists());
    }

    @Test
    void unknownTradeIsNotFound() throws Exception {
        mockMvc.perform(get("/api/selection/trades/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRADE_NOT_FOUND"));
    }
}
