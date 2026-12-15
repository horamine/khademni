package com.example.userservice.escale;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.escale.entity.Escale;
import com.example.userservice.escale.repository.EscaleInspirationRepository;
import com.example.userservice.escale.repository.EscaleRepository;
import com.example.userservice.escale.repository.PortNewsRepository;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.support.TestUsers;
import org.springframework.context.ApplicationContext;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.util.UUID;

/** Test data of the escales: members, images and a clean feed. */
final class EscaleData {

    static final String REQUEST = "la refonte du site d'une pâtisserie de Sfax";
    static final String ANSWER = "J'ai refait la page de commande en partant de ce que les clientes demandaient au téléphone.";
    static final String LESSON = "Écouter la caisse avant d'ouvrir Figma.";

    private final ApplicationContext context;

    EscaleData(ApplicationContext context) {
        this.context = context;
    }

    <T> T bean(Class<T> type) {
        return context.getBean(type);
    }

    void reset() {
        bean(EscaleInspirationRepository.class).deleteAll();
        bean(EscaleRepository.class).deleteAll();
        bean(PortNewsRepository.class).deleteAll();
    }

    /** A freelancer with a membership (an admitted member). */
    Freelancer member(String name) {
        Freelancer f = TestUsers.freelancer(bean(UserRepository.class), name);
        Membership m = new Membership();
        m.setUserId(f.getId());
        m.setMemberNumber("KH-T-" + UUID.randomUUID().toString().substring(0, 8));
        m.setFounder(false);
        m.setAdmittedOn(LocalDate.now());
        bean(MembershipRepository.class).save(m);
        return f;
    }

    /** An escale written straight in the database (no request), for the reading tests. */
    Escale escale(Freelancer author, String request) {
        Escale e = new Escale();
        e.setAuthorId(author.getId());
        e.setRequest(request);
        e.setAnswer(ANSWER);
        e.setLesson(LESSON);
        return bean(EscaleRepository.class).save(e);
    }

    static MockMultipartFile png() {
        BufferedImage image = new BufferedImage(40, 30, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            ImageIO.write(image, "png", out);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return new MockMultipartFile("file", "capture.png", "image/png", out.toByteArray());
    }
}
