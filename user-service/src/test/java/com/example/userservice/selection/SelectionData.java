package com.example.userservice.selection;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Criterion;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.entity.ProofType;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.CriterionRepository;
import com.example.userservice.selection.repository.DossierRepository;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.PromotionRepository;
import com.example.userservice.selection.repository.ProofRepository;
import com.example.userservice.selection.repository.ReferralCodeRepository;
import com.example.userservice.selection.repository.ReviewRepository;
import com.example.userservice.selection.repository.TradeRepository;
import com.example.userservice.support.TestUsers;
import org.springframework.context.ApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Test data of the selection; reset() empties what the tests create (métiers and standard stay). */
final class SelectionData {

    static final byte[] PDF = "%PDF-1.4\n% preuve de test\n".getBytes(StandardCharsets.ISO_8859_1);

    private final ApplicationContext context;

    SelectionData(ApplicationContext context) {
        this.context = context;
    }

    <T> T bean(Class<T> type) {
        return context.getBean(type);
    }

    void reset() {
        bean(ReferralCodeRepository.class).deleteAll();
        bean(ReviewRepository.class).deleteAll();
        bean(MembershipRepository.class).deleteAll();
        bean(ProofRepository.class).deleteAll();
        bean(DossierRepository.class).deleteAll();
        bean(PromotionRepository.class).deleteAll();
    }

    Trade trade(String code) {
        return bean(TradeRepository.class).findAll().stream()
                .filter(t -> t.getCode().equals(code)).findFirst().orElseThrow();
    }

    List<Criterion> criteria(Long tradeId) {
        return bean(CriterionRepository.class).findByTradeIdOrderByPositionAscIdAsc(tradeId);
    }

    Promotion promotion(String name, LocalDate opensOn, LocalDate closesOn, Map<Long, Integer> places) {
        Promotion p = new Promotion();
        p.setName(name);
        p.setOpensOn(opensOn);
        p.setClosesOn(closesOn);
        p.getPlaces().putAll(places);
        return bean(PromotionRepository.class).save(p);
    }

    /** A promotion open today. */
    Promotion openPromotion(String name, Map<Long, Integer> places) {
        LocalDate today = LocalDate.now();
        return promotion(name, today.minusDays(5), today.plusDays(30), places);
    }

    /** Moves the promotion in the past: it is closed. */
    void close(Promotion promotion) {
        promotion.setOpensOn(LocalDate.now().minusDays(60));
        promotion.setClosesOn(LocalDate.now().minusDays(1));
        bean(PromotionRepository.class).save(promotion);
    }

    /** A freelancer admitted in a métier (or a founder when tradeId is null). */
    Freelancer member(String name, Long tradeId) {
        Freelancer f = TestUsers.freelancer(bean(UserRepository.class), name);
        Membership m = new Membership();
        m.setUserId(f.getId());
        m.setMemberNumber("KH-T-" + UUID.randomUUID().toString().substring(0, 8));
        m.setTradeId(tradeId);
        m.setFounder(tradeId == null);
        m.setAdmittedOn(LocalDate.now());
        bean(MembershipRepository.class).save(m);
        return f;
    }

    /** JSON of a review: the same verdict on every criterion of the métier. */
    String review(long tradeId, String verdict, String recommendation) {
        String opinions = criteria(tradeId).stream()
                .map(c -> "{\"criterionId\":" + c.getId() + ",\"verdict\":\"" + verdict
                        + "\",\"comment\":\"Avis sur " + c.getId() + "\"}")
                .collect(Collectors.joining(","));
        return "{\"recommendation\":\"" + recommendation + "\",\"comment\":\"Bon travail\",\"opinions\":[" + opinions + "]}";
    }

    static String examiners(long a, long b) {
        return "{\"examinerIds\":[" + a + "," + b + "]}";
    }

    /** Opens a draft through the API and returns its id. */
    static long openDossier(MockMvc mvc, String token, long tradeId) throws Exception {
        String body = mvc.perform(post("/api/selection/dossiers").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"tradeId\":" + tradeId + "}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(body.replaceAll("^\\{\"id\":([0-9]+).*", "$1").replaceAll("(?s)[^0-9].*", ""));
    }

    /** Gives a proof for every criterion except the ones skipped. */
    void fillProofs(MockMvc mvc, String token, long dossierId, long tradeId, int skipLast) throws Exception {
        List<Criterion> criteria = criteria(tradeId);
        for (Criterion c : criteria.subList(0, criteria.size() - skipLast)) {
            String url = "/api/selection/dossiers/" + dossierId + "/proofs/" + c.getId();
            if (c.getProofType() == ProofType.FILE) {
                mvc.perform(multipart(url + "/file")
                                .file(new MockMultipartFile("file", "preuve.pdf", "application/pdf", PDF))
                                .header("Authorization", token))
                        .andExpect(status().isOk());
            } else {
                mvc.perform(put(url).header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                                .content("{\"value\":\"https://exemple.tn/preuve-" + c.getId() + "\"}"))
                        .andExpect(status().isOk());
            }
        }
    }

    /** Opens a draft, fills it and submits it: status DEPOSE. */
    long submittedDossier(MockMvc mvc, String token, long tradeId) throws Exception {
        long id = openDossier(mvc, token, tradeId);
        fillProofs(mvc, token, id, tradeId, 0);
        mvc.perform(post("/api/selection/dossiers/" + id + "/submit").header("Authorization", token))
                .andExpect(status().isOk());
        return id;
    }
}
