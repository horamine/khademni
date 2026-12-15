package com.example.userservice.escale;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.User;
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
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

import java.nio.charset.StandardCharsets;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Point 1: an escale, told by an admitted member in three fixed parts with an image. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class EscaleTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private ApplicationContext context;

    private EscaleData data;

    @BeforeEach
    void setUp() {
        data = new EscaleData(context);
        data.reset();
    }

    static MockMultipartHttpServletRequestBuilder escale(MockMultipartFile file) {
        MockMultipartHttpServletRequestBuilder b = multipart("/api/escales");
        if (file != null) {
            b.file(file);
        }
        return (MockMultipartHttpServletRequestBuilder) b.param("request", EscaleData.REQUEST)
                .param("answer", EscaleData.ANSWER).param("lesson", EscaleData.LESSON);
    }

    static MockMultipartHttpServletRequestBuilder update(Number id) {
        MockMultipartHttpServletRequestBuilder update = multipart(HttpMethod.PUT, "/api/escales/" + id);
        update.param("request", "la refonte du site d'une pâtisserie de Sousse")
                .param("answer", EscaleData.ANSWER).param("lesson", EscaleData.LESSON);
        return update;
    }

    private String token(User user) {
        return TestUsers.bearer(jwtService, user);
    }

    @Test
    void anAdmittedMemberTellsAnEscaleInThreePartsWithAnImage() throws Exception {
        Freelancer amel = data.member("Amel");
        String body = mockMvc.perform(escale(EscaleData.png()).header("Authorization", token(amel)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.request").value(EscaleData.REQUEST))
                .andExpect(jsonPath("$.answer").value(EscaleData.ANSWER))
                .andExpect(jsonPath("$.lesson").value(EscaleData.LESSON))
                .andExpect(jsonPath("$.author.name").value("Amel"))
                .andExpect(jsonPath("$.mine").value(true))
                .andReturn().getResponse().getContentAsString();

        // The image is served to an img tag (no token) with the key of its URL, as a clean JPEG
        String imageUrl = JsonPath.read(body, "$.imageUrl");
        mockMvc.perform(get(imageUrl))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg"));
        Number id = JsonPath.read(body, "$.id");
        mockMvc.perform(get("/api/escales/" + id + "/image")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/escales/" + id + "/image?v=0000000000000000")).andExpect(status().isNotFound());

        // Another signed-in reader sees it in the feed, not as theirs
        User client = TestUsers.client(userRepository, "Rania", "Sfax Digital");
        mockMvc.perform(get("/api/escales/feed").header("Authorization", token(client)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].type").value("ESCALE"))
                .andExpect(jsonPath("$.items[0].escale.mine").value(false));
    }

    @Test
    void withoutMembershipCardNobodyWritesAnEscale() throws Exception {
        Freelancer candidate = TestUsers.freelancer(userRepository, "Nour");
        mockMvc.perform(escale(EscaleData.png()).header("Authorization", token(candidate)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_A_MEMBER"));
        User client = TestUsers.client(userRepository, "Rania", "Sfax Digital");
        mockMvc.perform(escale(EscaleData.png()).header("Authorization", token(client)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_A_MEMBER"));
        // Without a token, Spring Security refuses before the controller (403 in this service)
        mockMvc.perform(escale(EscaleData.png())).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/escales/feed")).andExpect(status().isForbidden());
    }

    @Test
    void theImageIsCheckedLikeEveryUpload() throws Exception {
        Freelancer amel = data.member("Amel");
        mockMvc.perform(escale(null).header("Authorization", token(amel)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("FILE_REQUIRED"));
        // A script renamed .png is refused: the type is read from the bytes
        MockMultipartFile fake = new MockMultipartFile("file", "capture.png", "image/png",
                "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(escale(fake).header("Authorization", token(amel)))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.code").value("IMAGE_TYPE_INVALID"));
    }

    @Test
    void eachPartIsRequired() throws Exception {
        Freelancer amel = data.member("Amel");
        mockMvc.perform(multipart("/api/escales").file(EscaleData.png()).header("Authorization", token(amel))
                        .param("request", "court").param("answer", EscaleData.ANSWER).param("lesson", EscaleData.LESSON))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ESCALE_TEXT_INVALID"));
        mockMvc.perform(multipart("/api/escales").file(EscaleData.png()).header("Authorization", token(amel))
                        .param("request", EscaleData.REQUEST).param("answer", "   ").param("lesson", EscaleData.LESSON))
                .andExpect(jsonPath("$.code").value("ESCALE_TEXT_INVALID"));
    }

    @Test
    void onlyTheAuthorCorrectsAndTheAuthorOrAnAdminRemoves() throws Exception {
        Freelancer amel = data.member("Amel");
        Freelancer sami = data.member("Sami");
        String body = mockMvc.perform(escale(EscaleData.png()).header("Authorization", token(amel)))
                .andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(body, "$.id");

        mockMvc.perform(update(id).header("Authorization", token(sami)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ESCALE_NOT_YOURS"));
        mockMvc.perform(update(id).header("Authorization", token(amel)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.request").value("la refonte du site d'une pâtisserie de Sousse"));

        mockMvc.perform(delete("/api/escales/" + id).header("Authorization", token(sami)))
                .andExpect(status().isForbidden());
        User admin = TestUsers.admin(userRepository, "Admin");
        mockMvc.perform(delete("/api/escales/" + id).header("Authorization", token(admin)))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/escales/" + id).header("Authorization", token(amel)))
                .andExpect(status().isNotFound());
    }
}
