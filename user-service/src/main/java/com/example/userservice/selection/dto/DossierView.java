package com.example.userservice.selection.dto;

import com.example.userservice.selection.entity.Criterion;
import com.example.userservice.selection.entity.DossierStatus;
import com.example.userservice.selection.entity.ProofType;
import com.example.userservice.selection.entity.Verdict;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * An admission dossier as the API shows it. What is filled depends on who reads it
 * (the freelancer, an examiner, the admin): fields left null are not sent.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record DossierView(
        Long id,
        DossierStatus status,
        LocalDateTime createdAt,
        LocalDateTime submittedAt,
        LocalDateTime decidedAt,
        String decisionComment,
        Person freelancer,
        /** The freelancer used a referral code of a member: shown to the examiners. */
        boolean sponsored,
        PromotionRef promotion,
        TradeRef trade,
        boolean complete,
        List<Item> items,
        /** Admin: every review; examiner: their own; the freelancer never sees who examined. */
        List<ReviewView> reviews) {

    public record Person(Long id, String name) {
    }

    public record PromotionRef(Long id, String name, LocalDate opensOn, LocalDate closesOn) {
    }

    public record TradeRef(Long id, String code, String nameFr, String nameAr) {
    }

    /**
     * One criterion of the standard and the proof given for it (null when missing).
     * feedback: once the dossier is decided, what the examiners said on this criterion (for the freelancer).
     */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Item(Criterion criterion, ProofView proof, List<Feedback> feedback) {
    }

    /** Opinion of one examiner on a criterion, without naming the examiner. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Feedback(Verdict verdict, String comment) {
    }

    /** fileUrl is set for FILE proofs: GET it with the token to download the file. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ProofView(ProofType type, String value, String fileUrl, LocalDateTime updatedAt) {
    }
}
