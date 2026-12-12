package com.example.userservice.selection.service;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.selection.entity.Decision;
import com.example.userservice.selection.entity.Dossier;
import com.example.userservice.selection.entity.DossierStatus;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.entity.Review;
import com.example.userservice.selection.repository.DossierRepository;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.PromotionRepository;
import com.example.userservice.selection.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Decision of the admin once both examiners have sent their review.
 * ADMIS creates the membership (and its 3 referral codes), within the places of the métier in the promotion;
 * PAS_ENCORE keeps the opinions per criterion for the freelancer, who may apply again
 * in a later promotion.
 */
@Service
@RequiredArgsConstructor
public class DecisionService {

    private final DossierService dossierService;
    private final DossierRepository dossierRepository;
    private final ReviewRepository reviewRepository;
    private final MembershipRepository membershipRepository;
    private final PromotionRepository promotionRepository;
    private final PromotionService promotionService;
    private final ReferralService referralService;
    private final ApplicationEventPublisher events;

    @Transactional
    public Dossier decide(Long dossierId, Decision decision, String comment) {
        Dossier dossier = dossierService.get(dossierId);
        if (dossier.getStatus() != DossierStatus.EN_EXAMEN) {
            throw new ApiException(ErrorCode.DOSSIER_STATUS_INVALID);
        }
        List<Review> reviews = reviewRepository.findByDossierIdOrderByIdAsc(dossierId);
        if (reviews.size() < ExaminationService.EXAMINERS || !reviews.stream().allMatch(Review::isSubmitted)) {
            throw new ApiException(ErrorCode.REVIEWS_PENDING);
        }
        if (decision == Decision.ADMIS) {
            admit(dossier);
        }
        dossier.setStatus(decision == Decision.ADMIS ? DossierStatus.ADMIS : DossierStatus.PAS_ENCORE);
        dossier.setDecidedAt(LocalDateTime.now());
        dossier.setDecisionComment(comment == null || comment.isBlank() ? null : comment.trim());
        Dossier saved = dossierRepository.save(dossier);
        events.publishEvent(new AdmissionEvent(saved.getFreelancerId(),
                decision == Decision.ADMIS ? "ADMISSION_ADMITTED" : "ADMISSION_NOT_YET", saved.getId(),
                promotionService.get(saved.getPromotionId()).getName()));
        return saved;
    }

    private Membership admit(Dossier dossier) {
        if (membershipRepository.existsByUserId(dossier.getFreelancerId())) {
            throw new ApiException(ErrorCode.ALREADY_MEMBER);
        }
        // Locks the promotion: two admissions at the same time cannot both take the last place
        promotionRepository.lock(dossier.getPromotionId());
        Promotion promotion = promotionService.get(dossier.getPromotionId());
        int places = promotion.getPlaces().getOrDefault(dossier.getTradeId(), 0);
        if (membershipRepository.countByPromotionIdAndTradeId(promotion.getId(), dossier.getTradeId()) >= places) {
            throw new ApiException(ErrorCode.PROMOTION_FULL);
        }
        LocalDate today = promotionService.today();
        Membership membership = new Membership();
        membership.setUserId(dossier.getFreelancerId());
        membership.setTradeId(dossier.getTradeId());
        membership.setPromotionId(promotion.getId());
        membership.setDossierId(dossier.getId());
        membership.setFounder(false);
        membership.setAdmittedOn(today);
        membership.setMemberNumber("TMP-" + UUID.randomUUID().toString().substring(0, 24));
        membership = membershipRepository.saveAndFlush(membership);
        membership.setMemberNumber(memberNumber(today.getYear(), membership.getId()));
        membership = membershipRepository.save(membership);
        referralService.issue(membership.getUserId());
        return membership;
    }

    /** KH-2027-0042: year of admission and a number that never repeats. */
    static String memberNumber(int year, long id) {
        return String.format("KH-%d-%04d", year, id);
    }
}
