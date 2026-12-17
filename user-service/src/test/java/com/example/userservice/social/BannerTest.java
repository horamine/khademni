package com.example.userservice.social;

import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;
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
import org.springframework.test.web.servlet.ResultActions;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** « À la une »: banners written and chosen by the admin, shown to the members. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class BannerTest {

    @Autowired
    MockMvc mockMvc;
    @Autowired
    UserRepository userRepository;
    @Autowired
    JwtService jwtService;
    @Autowired
    ApplicationContext context;

    String adminToken;
    String memberToken;

    @BeforeEach
    void setUp() {
        new SocialData(context).reset();
        adminToken = TestUsers.bearer(jwtService, TestUsers.admin(userRepository, "Amira Admin"));
        memberToken = TestUsers.bearer(jwtService, TestUsers.freelancer(userRepository, "Salma Ben Ali"));
    }

    private static String body(String title, String link, int position, boolean active) {
        return """
                {"tone":"NUIT","kickerFr":"Promotion Djerba","kickerAr":"دفعة جربة",
                 "titleFr":"%s","titleAr":"","textFr":"Dépose tes trois meilleurs projets.",
                 "ctaFr":"Candidater","ctaAr":"قدّم","link":"%s","position":%d,"active":%b}
                """.formatted(title, link, position, active);
    }

    private ResultActions create(String token, String title, String link, int position, boolean active) throws Exception {
        return mockMvc.perform(post("/api/admin/une").header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON).content(body(title, link, position, active)));
    }

    private long id(ResultActions result) throws Exception {
        return ((Number) JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id")).longValue();
    }

    @Test
    void theAdminChoosesWhatTheHomePageShowsAndInWhichOrder() throws Exception {
        create(adminToken, "Les candidatures sont ouvertes.", "/selection", 2, true)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kickerAr").value("دفعة جربة"))
                // An Arabic text left empty is null: the page shows the French one
                .andExpect(jsonPath("$.titleAr").doesNotExist());
        long talent = id(create(adminToken, "Yasmine Trabelsi", "/freelancers/12", 1, true));
        long hidden = id(create(adminToken, "Brouillon", "/missions", 0, false));

        mockMvc.perform(get("/api/feed/une").header("Authorization", memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(talent))
                .andExpect(jsonPath("$[1].titleFr").value("Les candidatures sont ouvertes."));
        mockMvc.perform(get("/api/admin/une").header("Authorization", adminToken))
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].id").value(hidden));

        // Shown, then the talent removed
        mockMvc.perform(put("/api/admin/une/" + hidden).header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON).content(body("Médina Bike cherche son appli.", "/missions/3", 0, true)))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/admin/une/" + talent).header("Authorization", adminToken))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/feed/une").header("Authorization", memberToken))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].titleFr").value("Médina Bike cherche son appli."));
    }

    @Test
    void fiveBannersAtMostOnTheHomePage() throws Exception {
        for (int i = 0; i < 5; i++) {
            create(adminToken, "Bannière " + i, "/accueil", i, true).andExpect(status().isOk());
        }
        create(adminToken, "Une de trop", "/accueil", 6, true)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BANNER_LIMIT_REACHED"));
        // Hidden, it can wait
        long waiting = id(create(adminToken, "En attente", "/accueil", 6, false));
        mockMvc.perform(put("/api/admin/une/" + waiting).header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON).content(body("En attente", "/accueil", 6, true)))
                .andExpect(status().isConflict());
    }

    @Test
    void aLinkStaysInKhademni() throws Exception {
        for (String link : new String[]{"https://ailleurs.example", "//ailleurs.example", "javascript:alert(1)",
                "/\\ailleurs.example", "/a b", "missions"}) {
            create(adminToken, "Lien", link, 0, true).andExpect(status().isBadRequest());
        }
        create(adminToken, "Lien", "/missions?trade=3#haut", 0, true).andExpect(status().isOk());
    }

    @Test
    void onlyTheAdminWritesAndOnlyMembersRead() throws Exception {
        create(memberToken, "Moi aussi", "/accueil", 0, true).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/une").header("Authorization", memberToken)).andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/admin/une/1").header("Authorization", memberToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/feed/une")).andExpect(status().isForbidden());
        mockMvc.perform(put("/api/admin/une/999999").header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON).content(body("x", "/accueil", 0, false)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("BANNER_NOT_FOUND"));
    }
}
