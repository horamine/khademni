package com.example.userservice.controller;

import com.example.userservice.entity.Client;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class FreelancerFileControllerTest {

    /** A real 1x1 WebP image (lossless). */
    private static final byte[] WEBP = Base64.getDecoder().decode("UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==");
    private static final byte[] PDF = "%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;

    private Freelancer owner;
    private String ownerToken;

    @BeforeEach
    void setUp() {
        owner = TestUsers.freelancer(userRepository, "Yasmine");
        ownerToken = TestUsers.bearer(jwtService, owner);
    }

    private static byte[] png(int width, int height) throws Exception {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }

    private ResultActions upload(String path, String token, String fileName, String contentType, byte[] bytes)
            throws Exception {
        var request = multipart("/api/freelancers/" + owner.getId() + path)
                .file(new MockMultipartFile("file", fileName, contentType, bytes));
        if (token != null) {
            request.header("Authorization", token);
        }
        return mockMvc.perform(request);
    }

    // ---- photo ----

    @Test
    void photoIsResizedReencodedAndPublic() throws Exception {
        upload("/photo", ownerToken, "moi.png", "image/png", png(2000, 1000))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.photoUrl").isNotEmpty());

        byte[] served = mockMvc.perform(get("/api/freelancers/" + owner.getId() + "/photo"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn().getResponse().getContentAsByteArray();
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(served));
        assertThat(image.getWidth()).isEqualTo(512);
        assertThat(image.getHeight()).isEqualTo(256);
    }

    @Test
    void webpPhotoIsAccepted() throws Exception {
        upload("/photo", ownerToken, "moi.webp", "image/webp", WEBP).andExpect(status().isOk());
    }

    @Test
    void theRealContentDecidesNotTheExtension() throws Exception {
        byte[] script = "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8);
        upload("/photo", ownerToken, "moi.png", "image/png", script)
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.code").value("IMAGE_TYPE_INVALID"));
        // A PDF renamed .jpg is not an image either
        upload("/photo", ownerToken, "moi.jpg", "image/jpeg", PDF)
                .andExpect(jsonPath("$.code").value("IMAGE_TYPE_INVALID"));
    }

    @Test
    void aBrokenImageWithAValidSignatureIsRefused() throws Exception {
        byte[] broken = Arrays.copyOf(png(10, 10), 20);
        upload("/photo", ownerToken, "moi.png", "image/png", broken)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("IMAGE_UNREADABLE"));
    }

    @Test
    void photoOver2MbIsRefused() throws Exception {
        byte[] big = Arrays.copyOf(png(1, 1), 2 * 1024 * 1024 + 1);
        upload("/photo", ownerToken, "moi.png", "image/png", big)
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.code").value("IMAGE_TOO_LARGE"));
    }

    @Test
    void onlyTheOwnerUploadsThePhoto() throws Exception {
        Freelancer other = TestUsers.freelancer(userRepository, "Karim");
        upload("/photo", TestUsers.bearer(jwtService, other), "x.png", "image/png", png(5, 5))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PROFILE_NOT_OWNED"));
        upload("/photo", null, "x.png", "image/png", png(5, 5))
                .andExpect(status().isForbidden());
    }

    // ---- CV ----

    @Test
    void cvMustBeARealPdfUnder5Mb() throws Exception {
        upload("/cv", ownerToken, "cv.pdf", "application/pdf", png(5, 5))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.code").value("CV_TYPE_INVALID"));
        upload("/cv", ownerToken, "cv.pdf", "application/pdf", Arrays.copyOf(PDF, 5 * 1024 * 1024 + 1))
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.code").value("CV_TOO_LARGE"));
        upload("/cv", ownerToken, "mon cv.pdf", "application/pdf", PDF)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasCv").value(true))
                .andExpect(jsonPath("$.cvFile").doesNotExist());
    }

    @Test
    void cvIsReservedToCompanies() throws Exception {
        upload("/cv", ownerToken, "cv.pdf", "application/pdf", PDF).andExpect(status().isOk());
        String cvUrl = "/api/freelancers/" + owner.getId() + "/cv";

        Client company = TestUsers.client(userRepository, "Lina", "Sfax Digital");
        mockMvc.perform(get(cvUrl).header("Authorization", TestUsers.bearer(jwtService, company)))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.startsWith("attachment")))
                .andExpect(content().bytes(PDF));

        Freelancer other = TestUsers.freelancer(userRepository, "Karim");
        mockMvc.perform(get(cvUrl).header("Authorization", TestUsers.bearer(jwtService, other)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CV_RESERVED_TO_COMPANIES"));
        mockMvc.perform(get(cvUrl)).andExpect(status().isForbidden());

        // The freelancer can check their own CV
        mockMvc.perform(get(cvUrl).header("Authorization", ownerToken)).andExpect(status().isOk());
    }

    // ---- realisation image ----

    @Test
    void realisationImageIsStoredAndPublic() throws Exception {
        String body = mockMvc.perform(post("/api/freelancers/" + owner.getId() + "/realisations")
                        .header("Authorization", ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Boutique en ligne\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String id = body.replaceAll(".*\"id\":([0-9]+).*", "$1");

        upload("/realisations/" + id + "/image", ownerToken, "shot.png", "image/png", png(1600, 900))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageUrl").isNotEmpty());
        mockMvc.perform(get("/api/freelancers/" + owner.getId() + "/realisations/" + id + "/image"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG));
    }

    @Test
    void aRealisationHasUpToThreeScreenshotsAndTheNextOneReplacesTheMainOne() throws Exception {
        String body = mockMvc.perform(post("/api/freelancers/" + owner.getId() + "/realisations")
                        .header("Authorization", ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Boutique en ligne\"}"))
                .andReturn().getResponse().getContentAsString();
        String id = body.replaceAll(".*\"id\":([0-9]+).*", "$1");
        String captures = "/realisations/" + id + "/captures";

        for (int i = 0; i < 3; i++) {
            upload(captures, ownerToken, "shot.png", "image/png", png(400, 300)).andExpect(status().isOk());
        }
        upload(captures, ownerToken, "shot.png", "image/png", png(400, 300))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REALISATION_CAPTURES_FULL"));
        upload(captures, null, "shot.png", "image/png", png(400, 300)).andExpect(status().isForbidden());

        String base = "/api/freelancers/" + owner.getId() + captures;
        mockMvc.perform(get(base + "/2"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG));
        String before = mockMvc.perform(get(base.replace(captures, "/realisations")).header("Authorization", ownerToken))
                .andExpect(jsonPath("$[0].captureUrls.length()").value(3))
                .andReturn().getResponse().getContentAsString();
        // The "?v=" of the second screenshot: after the main one is removed, it comes first
        String secondVersion = before.split("/captures/1\\?v=")[1].substring(0, 8);

        mockMvc.perform(delete(base + "/0").header("Authorization", ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.captureUrls.length()").value(2))
                .andExpect(jsonPath("$.imageUrl").value(org.hamcrest.Matchers.endsWith("?v=" + secondVersion)));
        mockMvc.perform(get(base + "/2")).andExpect(status().isNotFound());
    }
}
