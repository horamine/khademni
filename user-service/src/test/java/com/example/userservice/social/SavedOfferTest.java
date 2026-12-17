package com.example.userservice.social;

import com.example.userservice.entity.Client;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.TradeRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.social.repository.SavedOfferRepository;
import com.example.userservice.support.TestUsers;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The heart of an offer card: kept for later, per person, never counted. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class SavedOfferTest {

    @Autowired
    MockMvc mockMvc;
    @Autowired
    UserRepository userRepository;
    @Autowired
    TradeRepository tradeRepository;
    @Autowired
    SavedOfferRepository savedOfferRepository;
    @Autowired
    JwtService jwtService;
    @Autowired
    ApplicationContext context;

    String yasmineToken;
    String companyToken;
    String otherToken;
    long siteId;
    long logoId;

    @BeforeEach
    void setUp() throws Exception {
        SocialData data = new SocialData(context);
        data.reset();
        Trade front = tradeRepository.findAll().stream().filter(t -> t.getCode().equals("FRONTEND_DEV")).findFirst().orElseThrow();
        Freelancer yasmine = data.member("Yasmine Trabelsi", front.getId());
        yasmineToken = TestUsers.bearer(jwtService, yasmine);
        Client company = TestUsers.client(userRepository, "Leila Ben Ali", "Zitouna Oils");
        companyToken = TestUsers.bearer(jwtService, company);
        otherToken = TestUsers.bearer(jwtService, TestUsers.client(userRepository, "Karim", "Médina Bike"));
        siteId = offer("Je crée ton site vitrine", front.getId());
        logoId = offer("Je dessine ton logo", front.getId());
    }

    private long offer(String title, long tradeId) throws Exception {
        String body = mockMvc.perform(post("/api/offers").header("Authorization", yasmineToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"" + title + "\",\"tradeId\":" + tradeId + ",\"priceFrom\":450}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    @Test
    void keepsAnOfferForItsReaderOnly() throws Exception {
        mockMvc.perform(put("/api/offers/" + siteId + "/save").header("Authorization", companyToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.saved").value(true));
        // Twice is the same as once
        mockMvc.perform(put("/api/offers/" + siteId + "/save").header("Authorization", companyToken))
                .andExpect(jsonPath("$.saved").value(true));
        assertThat(savedOfferRepository.count()).isEqualTo(1);

        mockMvc.perform(get("/api/offers").header("Authorization", companyToken))
                .andExpect(jsonPath("$[?(@.id == " + siteId + ")].saved").value(true))
                .andExpect(jsonPath("$[?(@.id == " + logoId + ")].saved").value(false));
        // Someone else does not see it kept; a visitor neither
        mockMvc.perform(get("/api/offers").header("Authorization", otherToken))
                .andExpect(jsonPath("$[?(@.id == " + siteId + ")].saved").value(false));
        mockMvc.perform(get("/api/offers"))
                .andExpect(jsonPath("$[?(@.id == " + siteId + ")].saved").value(false));
        // No count anywhere
        mockMvc.perform(get("/api/offers"))
                .andExpect(jsonPath("$[0].saveCount").doesNotExist());
    }

    @Test
    void listsTheKeptOffersTheLastFirstAndForgetsThem() throws Exception {
        mockMvc.perform(put("/api/offers/" + siteId + "/save").header("Authorization", companyToken));
        mockMvc.perform(put("/api/offers/" + logoId + "/save").header("Authorization", companyToken));
        mockMvc.perform(get("/api/offers/saved").header("Authorization", companyToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(logoId))
                .andExpect(jsonPath("$[0].saved").value(true));

        mockMvc.perform(delete("/api/offers/" + logoId + "/save").header("Authorization", companyToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.saved").value(false));
        mockMvc.perform(get("/api/offers/saved").header("Authorization", companyToken))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(siteId));
    }

    @Test
    void aVisitorCannotKeepAndAWithdrawnOfferLeavesNoHeart() throws Exception {
        mockMvc.perform(put("/api/offers/" + siteId + "/save")).andExpect(status().isForbidden());
        mockMvc.perform(put("/api/offers/999999/save").header("Authorization", companyToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("OFFER_NOT_FOUND"));

        mockMvc.perform(put("/api/offers/" + siteId + "/save").header("Authorization", companyToken));
        mockMvc.perform(delete("/api/offers/" + siteId).header("Authorization", yasmineToken))
                .andExpect(status().isNoContent());
        assertThat(savedOfferRepository.count()).isZero();
        mockMvc.perform(get("/api/offers/saved").header("Authorization", companyToken))
                .andExpect(jsonPath("$.length()").value(0));
    }
}
