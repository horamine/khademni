package com.example.userservice.escale;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Governorate;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.PromotionRepository;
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

import java.time.LocalDate;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Point 3: « Nouvelles du port » and « Arrivés au port ». */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class PortNewsTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private MembershipRepository membershipRepository;
    @Autowired
    private PromotionRepository promotionRepository;
    @Autowired
    private TradeRepository tradeRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private ApplicationContext context;

    private EscaleData data;
    private String admin;

    @BeforeEach
    void setUp() {
        data = new EscaleData(context);
        data.reset();
        admin = TestUsers.bearer(jwtService, TestUsers.admin(userRepository, "Admin"));
    }

    private Promotion promotion() {
        Promotion p = new Promotion();
        p.setName("Tabarka-" + UUID.randomUUID().toString().substring(0, 6));
        p.setOpensOn(LocalDate.of(2026, 3, 1));
        p.setClosesOn(LocalDate.of(2026, 4, 30));
        return promotionRepository.save(p);
    }

    @Test
    void theAdminAnnouncesAPartnerInTheFeed() throws Exception {
        mockMvc.perform(post("/api/escales/news").header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"kind":"PARTENAIRE","titleFr":"Le Lab de Sousse nous rejoint","titleAr":"مخبر سوسة ينضمّ إلينا",
                                 "textFr":"Ses équipes publieront leurs missions ici.","textAr":"ستنشر فرقه مهمّاتها هنا.",
                                 "link":"https://lab-sousse.tn"}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kind").value("PARTENAIRE"));
        String member = TestUsers.bearer(jwtService, data.member("Amel"));
        mockMvc.perform(get("/api/escales/feed").header("Authorization", member))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].type").value("NEWS"))
                .andExpect(jsonPath("$.items[0].news.titleFr").value("Le Lab de Sousse nous rejoint"))
                .andExpect(jsonPath("$.items[0].news.titleAr").value("مخبر سوسة ينضمّ إلينا"));
    }

    @Test
    void onlyTheAdminPublishesNews() throws Exception {
        String member = TestUsers.bearer(jwtService, data.member("Amel"));
        mockMvc.perform(post("/api/escales/news").header("Authorization", member).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"kind\":\"METIER\",\"titleFr\":\"Nouveau métier\",\"titleAr\":\"مهنة جديدة\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void aNewsNeedsItsTitlesAndASafeLink() throws Exception {
        mockMvc.perform(post("/api/escales/news").header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"kind\":\"METIER\",\"titleFr\":\"Nouveau métier\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("NEWS_INVALID"));
        mockMvc.perform(post("/api/escales/news").header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"kind\":\"METIER\",\"titleFr\":\"a\",\"titleAr\":\"b\",\"link\":\"javascript:alert(1)\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/escales/news").header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"kind\":\"METIER\",\"titleFr\":\"a\",\"titleAr\":\"b\",\"link\":\"//evil.example\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/escales/news").header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"kind\":\"ARRIVEES\"}"))
                .andExpect(jsonPath("$.code").value("NEWS_INVALID"));
    }

    @Test
    void arrivedAtThePortShowsThePortraitsOfTheNewMembersWithoutAnyCount() throws Exception {
        Promotion tabarka = promotion();
        Long tradeId = tradeRepository.findAll().get(0).getId();
        Freelancer yasmine = data.member("Yasmine");
        yasmine.setCity(Governorate.BIZERTE);
        userRepository.save(yasmine);
        Freelancer mehdi = data.member("Mehdi");
        for (Freelancer f : new Freelancer[]{yasmine, mehdi}) {
            Membership m = membershipRepository.findByUserId(f.getId()).orElseThrow();
            m.setPromotionId(tabarka.getId());
            m.setTradeId(tradeId);
            membershipRepository.save(m);
        }
        data.member("Ailleurs"); // another promotion: not in the portraits

        mockMvc.perform(post("/api/escales/news").header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"kind\":\"ARRIVEES\",\"promotionId\":" + tabarka.getId() + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.promotion").value(tabarka.getName()))
                .andExpect(jsonPath("$.arrivals", hasSize(2)))
                .andExpect(jsonPath("$.arrivals[0].name").value("Yasmine"))
                .andExpect(jsonPath("$.arrivals[0].city").value("BIZERTE"))
                .andExpect(jsonPath("$.arrivals[0].tradeFr").exists())
                .andExpect(jsonPath("$.arrivals[0].email").doesNotExist())
                .andExpect(jsonPath("$.count").doesNotExist())
                .andExpect(jsonPath("$.total").doesNotExist());
    }
}
