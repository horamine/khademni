package com.example.userservice.social;

import com.example.userservice.entity.Client;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Realisation;
import com.example.userservice.repository.RealisationRepository;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.TradeRepository;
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

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** « + Suivre », « À suivre » and « Offres des membres ». */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class FollowAndOfferTest {

    @Autowired
    MockMvc mockMvc;
    @Autowired
    UserRepository userRepository;
    @Autowired
    TradeRepository tradeRepository;
    @Autowired
    RealisationRepository realisationRepository;
    @Autowired
    JwtService jwtService;
    @Autowired
    ApplicationContext context;

    Trade front;
    Trade design;
    Freelancer yasmine;
    String yasmineToken;
    Client company;
    String companyToken;

    @BeforeEach
    void setUp() {
        SocialData data = new SocialData(context);
        data.reset();
        front = tradeRepository.findAll().stream().filter(t -> t.getCode().equals("FRONTEND_DEV")).findFirst().orElseThrow();
        design = tradeRepository.findAll().stream().filter(t -> !t.getId().equals(front.getId())).findFirst().orElseThrow();
        yasmine = data.member("Yasmine Trabelsi", front.getId());
        yasmineToken = TestUsers.bearer(jwtService, yasmine);
        company = TestUsers.client(userRepository, "Leila Ben Ali", "Zitouna Oils");
        companyToken = TestUsers.bearer(jwtService, company);
    }

    private ResultActions offer(String token, String title, long tradeId, int price) throws Exception {
        return mockMvc.perform(post("/api/offers").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"" + title + "\",\"tradeId\":" + tradeId + ",\"priceFrom\":" + price + "}"));
    }

    @Test
    void followThenUnfollow() throws Exception {
        mockMvc.perform(put("/api/follows/" + yasmine.getId()).header("Authorization", companyToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.following").value(true));
        mockMvc.perform(post("/api/feed").header("Authorization", yasmineToken)
                .contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"Boutique en ligne livrée.\"}"));
        mockMvc.perform(get("/api/feed").header("Authorization", companyToken))
                .andExpect(jsonPath("$.items[0].following").value(true));
        mockMvc.perform(delete("/api/follows/" + yasmine.getId()).header("Authorization", companyToken))
                .andExpect(jsonPath("$.following").value(false));
        mockMvc.perform(get("/api/feed").header("Authorization", companyToken))
                .andExpect(jsonPath("$.items[0].following").value(false));
    }

    @Test
    void notOneselfNorSomeoneUnknown() throws Exception {
        mockMvc.perform(put("/api/follows/" + yasmine.getId()).header("Authorization", yasmineToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("FOLLOW_SELF"));
        mockMvc.perform(put("/api/follows/999999").header("Authorization", yasmineToken))
                .andExpect(status().isNotFound());
    }

    @Test
    void suggestionsLeaveOutTheReaderAndThePeopleFollowed() throws Exception {
        Freelancer nour = new SocialData(context).member("Nour Hammami", front.getId());
        mockMvc.perform(get("/api/follows/suggestions?size=10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItem(nour.getId().intValue())));
        mockMvc.perform(put("/api/follows/" + nour.getId()).header("Authorization", yasmineToken));
        mockMvc.perform(get("/api/follows/suggestions?size=10").header("Authorization", yasmineToken))
                .andExpect(jsonPath("$[*].id", not(hasItem(nour.getId().intValue()))))
                .andExpect(jsonPath("$[*].id", not(hasItem(yasmine.getId().intValue()))));
    }

    @Test
    void aMemberOffersAServiceThatEverybodyReads() throws Exception {
        Realisation r = new Realisation();
        r.setFreelancerId(yasmine.getId());
        r.setTitle("Boutique Zitouna");
        r.setImageFile("abcdef12-capture.png");
        realisationRepository.save(r);

        offer(yasmineToken, "Je crée ton site vitrine bilingue, en français et en arabe", front.getId(), 450)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.priceFrom").value(450))
                .andExpect(jsonPath("$.level").value("MEMBER"))
                .andExpect(jsonPath("$.mine").value(true));
        mockMvc.perform(get("/api/offers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value(startsWith("Je crée")))
                .andExpect(jsonPath("$[0].trade.code").value("FRONTEND_DEV"))
                .andExpect(jsonPath("$[0].freelancer.name").value("Yasmine Trabelsi"))
                .andExpect(jsonPath("$[0].imageUrl").value(startsWith("/api/freelancers/" + yasmine.getId() + "/realisations/")))
                .andExpect(jsonPath("$[0].ratingCount").value(0));
    }

    @Test
    void offersAreFilteredByTradeAndWords() throws Exception {
        offer(yasmineToken, "Je crée ton site vitrine", front.getId(), 450).andExpect(status().isOk());
        offer(yasmineToken, "Je dessine ton logo", design.getId(), 300).andExpect(status().isOk());
        mockMvc.perform(get("/api/offers?trade=FRONTEND_DEV"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Je crée ton site vitrine"));
        mockMvc.perform(get("/api/offers?q=LOGO"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].priceFrom").value(300));
    }

    @Test
    void onlyMembersOfferAndInTheFirstPerson() throws Exception {
        Freelancer candidate = TestUsers.freelancer(userRepository, "Pas encore membre");
        offer(TestUsers.bearer(jwtService, candidate), "Je fais des sites", front.getId(), 200)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_A_MEMBER"));
        offer(companyToken, "Je fais des sites", front.getId(), 200)
                .andExpect(status().isForbidden());
        offer(yasmineToken, "Création de sites vitrines", front.getId(), 200)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("OFFER_TITLE_INVALID"));
        offer(yasmineToken, "J'écris tes textes de site", front.getId(), 5)
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/offers").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Je fais des sites\",\"tradeId\":1,\"priceFrom\":100}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void fiveOffersAtMostAndOnlyTheAuthorRemovesOne() throws Exception {
        for (int i = 1; i <= 5; i++) {
            offer(yasmineToken, "Je propose le service " + i, front.getId(), 100 * i).andExpect(status().isOk());
        }
        offer(yasmineToken, "Je propose un sixième service", front.getId(), 100)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("OFFER_LIMIT_REACHED"));
        String mine = mockMvc.perform(get("/api/offers/mine").header("Authorization", yasmineToken))
                .andExpect(jsonPath("$.length()").value(5))
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) com.jayway.jsonpath.JsonPath.read(mine, "$[0].id")).longValue();
        mockMvc.perform(delete("/api/offers/" + id).header("Authorization", companyToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("OFFER_NOT_YOURS"));
        mockMvc.perform(delete("/api/offers/" + id).header("Authorization", yasmineToken))
                .andExpect(status().isNoContent());
    }
}
