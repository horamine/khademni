package com.example.userservice.selection.service;

import com.example.userservice.entity.Role;
import com.example.userservice.entity.User;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.dto.DossierView;
import com.example.userservice.selection.dto.ReviewRequest;
import com.example.userservice.selection.entity.Criterion;
import com.example.userservice.selection.entity.CriterionOpinion;
import com.example.userservice.selection.entity.Dossier;
import com.example.userservice.selection.entity.DossierStatus;
import com.example.userservice.selection.entity.Review;
import com.example.userservice.selection.repository.DossierRepository;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Examination of a deposited dossier: the admin assigns 2 examiners (admitted members of the
 * same métier, or admins), never the candidate, never their sponsor. Each one gives an opinion
 * per criterion and a recommendation.
 */
@Service
@RequiredArgsConstructor
public class ExaminationService {

    public static final int EXAMINERS = 2;

    private final DossierService dossierService;
    private final DossierRepository dossierRepository;
    private final ReviewRepository reviewRepository;
    private final MembershipRepository membershipRepository;
    private final StandardService standardService;
    private final UserRepository userRepository;
    private final SelectionUsers users;
    private final ReferralService referralService;
    private final PromotionService promotionService;
    private final ApplicationEventPublisher events;

    /** DEPOSE -> EN_EXAMEN. While no review is sent, the admin may change the examiners. */
    @Transactional
    public Dossier assign(Long dossierId, List<Long> examinerIds) {
        Dossier dossier = dossierService.get(dossierId);
        List<Review> current = reviewRepository.findByDossierIdOrderByIdAsc(dossierId);
        if (dossier.getStatus() == DossierStatus.EN_EXAMEN) {
            if (current.stream().anyMatch(Review::isSubmitted)) {
                throw new ApiException(ErrorCode.EXAMINERS_LOCKED);
            }
        } else if (dossier.getStatus() != DossierStatus.DEPOSE) {
            throw new ApiException(ErrorCode.DOSSIER_STATUS_INVALID);
        }
        Set<Long> ids = new LinkedHashSet<>(examinerIds.stream().filter(Objects::nonNull).toList());
        if (ids.size() != EXAMINERS || examinerIds.size() != EXAMINERS) {
            throw new ApiException(ErrorCode.EXAMINERS_COUNT_INVALID);
        }
        for (Long id : ids) {
            checkExaminer(dossier, users.get(id));
        }
        reviewRepository.deleteAll(current);
        reviewRepository.flush();
        for (Long id : ids) {
            Review review = new Review();
            review.setDossierId(dossierId);
            review.setExaminerId(id);
            review.setAssignedAt(LocalDateTime.now());
            reviewRepository.save(review);
        }
        boolean firstAssignment = dossier.getStatus() == DossierStatus.DEPOSE;
        dossier.setStatus(DossierStatus.EN_EXAMEN);
        Dossier saved = dossierRepository.save(dossier);
        if (firstAssignment) {
            events.publishEvent(new AdmissionEvent(saved.getFreelancerId(), "ADMISSION_IN_REVIEW", saved.getId(),
                    promotionService.get(saved.getPromotionId()).getName()));
        }
        return saved;
    }

    /** Throws the reason why this user cannot examine this dossier. */
    void checkExaminer(Dossier dossier, User examiner) {
        if (examiner.getId().equals(dossier.getFreelancerId())) {
            throw new ApiException(ErrorCode.EXAMINER_OWN_DOSSIER);
        }
        if (referralService.sponsorOf(dossier.getFreelancerId()).filter(examiner.getId()::equals).isPresent()) {
            throw new ApiException(ErrorCode.EXAMINER_IS_SPONSOR);
        }
        if (!isQualified(dossier, examiner)) {
            throw new ApiException(ErrorCode.EXAMINER_NOT_ELIGIBLE);
        }
    }

    /** An admin, or an admitted member of the métier of the dossier (founders have no métier). */
    private boolean isQualified(Dossier dossier, User user) {
        if (user.getRole() == Role.ADMIN) {
            return true;
        }
        return membershipRepository.findByUserId(user.getId())
                .filter(m -> !m.isFounder() && dossier.getTradeId().equals(m.getTradeId()))
                .isPresent();
    }

    /** Who the admin may choose for this dossier: admins and admitted members of the métier, minus excluded ones. */
    public List<DossierView.Person> eligibleExaminers(Long dossierId) {
        Dossier dossier = dossierService.get(dossierId);
        List<User> candidates = new ArrayList<>(userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.ADMIN).toList());
        Map<Long, User> members = userRepository.findAllById(membershipRepository
                        .findByTradeIdAndFounderFalse(dossier.getTradeId()).stream().map(m -> m.getUserId()).toList())
                .stream().collect(Collectors.toMap(User::getId, u -> u));
        candidates.addAll(members.values());
        return candidates.stream()
                .filter(u -> {
                    try {
                        checkExaminer(dossier, u);
                        return true;
                    } catch (ApiException e) {
                        return false;
                    }
                })
                .map(u -> new DossierView.Person(u.getId(), u.getName()))
                .toList();
    }

    /** The examiner sends (or corrects, until the decision) an opinion for every criterion and a recommendation. */
    @Transactional
    public Review review(Long dossierId, ReviewRequest request, User examiner) {
        Dossier dossier = dossierService.get(dossierId);
        Review review = reviewRepository.findByDossierIdAndExaminerId(dossierId, examiner.getId())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_ASSIGNED_EXAMINER));
        if (dossier.getStatus() != DossierStatus.EN_EXAMEN) {
            throw new ApiException(ErrorCode.DOSSIER_STATUS_INVALID);
        }
        List<Criterion> criteria = standardService.criteria(dossier.getTradeId());
        Map<Long, ReviewRequest.Opinion> byCriterion = request.opinions().stream()
                .collect(Collectors.toMap(ReviewRequest.Opinion::criterionId, o -> o, (a, b) -> b));
        if (byCriterion.size() != criteria.size()
                || !criteria.stream().allMatch(c -> byCriterion.containsKey(c.getId()))) {
            throw new ApiException(ErrorCode.REVIEW_INCOMPLETE);
        }
        review.getOpinions().clear();
        for (Criterion c : criteria) {
            ReviewRequest.Opinion o = byCriterion.get(c.getId());
            review.getOpinions().add(new CriterionOpinion(c.getId(), o.verdict(), blankToNull(o.comment())));
        }
        review.setRecommendation(request.recommendation());
        review.setComment(blankToNull(request.comment()));
        review.setSubmittedAt(LocalDateTime.now());
        return reviewRepository.save(review);
    }

    /** Dossiers this user has to examine (or examined), most recent assignment first. */
    public List<DossierView> mine(User examiner) {
        return reviewRepository.findByExaminerIdOrderByAssignedAtDesc(examiner.getId()).stream()
                .map(r -> dossierService.view(dossierService.get(r.getDossierId()), examiner))
                .toList();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
