package com.example.userservice.selection.service;

import com.example.userservice.entity.Role;
import com.example.userservice.entity.User;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.selection.dto.DossierView;
import com.example.userservice.selection.dto.ReviewView;
import com.example.userservice.selection.entity.Criterion;
import com.example.userservice.selection.entity.Dossier;
import com.example.userservice.selection.entity.DossierStatus;
import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.entity.Review;
import com.example.userservice.selection.entity.Proof;
import com.example.userservice.selection.entity.ProofType;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.DossierRepository;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.ProofRepository;
import com.example.userservice.selection.repository.ReferralCodeRepository;
import com.example.userservice.selection.repository.ReviewRepository;
import com.example.userservice.storage.FileStorageService;
import com.example.userservice.storage.FileStorageService.Kind;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Admission dossiers: a freelancer opens one per promotion (for one métier), gives one proof
 * per criterion of the standard while it is a draft, then submits it before the promotion closes.
 */
@Service
@RequiredArgsConstructor
public class DossierService {

    public static final int MAX_TEXT = 4000;
    public static final int MAX_URL = 500;

    private final DossierRepository dossierRepository;
    private final ProofRepository proofRepository;
    private final ReviewRepository reviewRepository;
    private final MembershipRepository membershipRepository;
    private final ReferralCodeRepository referralCodeRepository;
    private final PromotionService promotionService;
    private final TradeService tradeService;
    private final StandardService standardService;
    private final SelectionUsers users;
    private final FileStorageService storage;
    private final ApplicationEventPublisher events;

    // ---- reading ----

    public Dossier get(Long id) {
        return dossierRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.DOSSIER_NOT_FOUND));
    }

    /** The owner, its examiners and the admin read a dossier; anyone else gets DOSSIER_NOT_YOURS. */
    public Dossier readable(Long id, User user) {
        Dossier dossier = get(id);
        if (!canRead(dossier, user)) {
            throw new ApiException(ErrorCode.DOSSIER_NOT_YOURS);
        }
        return dossier;
    }

    private boolean canRead(Dossier dossier, User user) {
        return SelectionUsers.isAdmin(user) || dossier.getFreelancerId().equals(user.getId())
                || reviewRepository.existsByDossierIdAndExaminerId(dossier.getId(), user.getId());
    }

    public List<DossierView> mine(User user) {
        return dossierRepository.findByFreelancerIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(d -> view(d, user)).toList();
    }

    public List<DossierView> search(DossierStatus status, Long promotionId, User admin) {
        return dossierRepository.search(status, promotionId).stream().map(d -> view(d, admin)).toList();
    }

    public DossierView view(Dossier dossier, User reader) {
        Promotion promotion = promotionService.get(dossier.getPromotionId());
        Trade trade = tradeService.get(dossier.getTradeId());
        Map<Long, Proof> proofs = proofRepository.findByDossierId(dossier.getId()).stream()
                .collect(Collectors.toMap(Proof::getCriterionId, Function.identity()));
        List<Criterion> criteria = standardService.criteria(dossier.getTradeId());
        Map<Long, List<DossierView.Feedback>> feedback = feedback(dossier, reader);
        List<DossierView.Item> items = criteria.stream()
                .map(c -> new DossierView.Item(c, proofView(dossier, proofs.get(c.getId())), feedback.get(c.getId())))
                .toList();
        boolean complete = criteria.stream().allMatch(c -> proofs.containsKey(c.getId()));
        return new DossierView(dossier.getId(), dossier.getStatus(), dossier.getCreatedAt(), dossier.getSubmittedAt(),
                dossier.getDecidedAt(), dossier.getDecisionComment(),
                new DossierView.Person(dossier.getFreelancerId(), users.name(dossier.getFreelancerId())),
                referralCodeRepository.existsByUsedById(dossier.getFreelancerId()),
                new DossierView.PromotionRef(promotion.getId(), promotion.getName(), promotion.getOpensOn(),
                        promotion.getClosesOn()),
                new DossierView.TradeRef(trade.getId(), trade.getCode(), trade.getNameFr(), trade.getNameAr()),
                complete, items, reviews(dossier, reader));
    }

    /**
     * Once the dossier is decided, its author sees what the examiners said on each criterion
     * (verdict and comment, never who said it): that is what to work on before the next promotion.
     */
    private Map<Long, List<DossierView.Feedback>> feedback(Dossier dossier, User reader) {
        if (!dossier.getStatus().isDecided() || !dossier.getFreelancerId().equals(reader.getId())) {
            return Map.of();
        }
        return reviewRepository.findByDossierIdOrderByIdAsc(dossier.getId()).stream()
                .filter(Review::isSubmitted)
                .flatMap(r -> r.getOpinions().stream())
                .collect(Collectors.groupingBy(o -> o.getCriterionId(),
                        Collectors.mapping(o -> new DossierView.Feedback(o.getVerdict(), o.getComment()),
                                Collectors.toList())));
    }

    /** Admin: all reviews; examiner: their own; anyone else: none. */
    private List<ReviewView> reviews(Dossier dossier, User reader) {
        boolean admin = SelectionUsers.isAdmin(reader);
        List<ReviewView> reviews = reviewRepository.findByDossierIdOrderByIdAsc(dossier.getId()).stream()
                .filter(r -> admin || r.getExaminerId().equals(reader.getId()))
                .map(this::reviewView)
                .toList();
        return reviews.isEmpty() ? null : reviews;
    }

    private ReviewView reviewView(Review r) {
        return new ReviewView(new DossierView.Person(r.getExaminerId(), users.name(r.getExaminerId())),
                r.getAssignedAt(), r.getSubmittedAt(), r.getRecommendation(), r.getComment(), List.copyOf(r.getOpinions()));
    }

    private static DossierView.ProofView proofView(Dossier dossier, Proof proof) {
        if (proof == null) {
            return null;
        }
        String fileUrl = proof.getFileName() == null ? null
                : "/api/selection/dossiers/" + dossier.getId() + "/proofs/" + proof.getCriterionId() + "/file";
        return new DossierView.ProofView(proof.getType(), proof.getValue(), fileUrl, proof.getUpdatedAt());
    }

    // ---- the freelancer's draft ----

    /** Opens a draft in the promotion open today. */
    @Transactional
    public Dossier create(Long tradeId, User user) {
        if (user.getRole() != Role.FREELANCER) {
            throw new ApiException(ErrorCode.FREELANCER_ONLY);
        }
        Promotion promotion = promotionService.current();
        Trade trade = tradeService.get(tradeId);
        if (!trade.isActive() || !promotion.getPlaces().containsKey(trade.getId())) {
            throw new ApiException(ErrorCode.TRADE_NOT_IN_PROMOTION);
        }
        checkCanApply(user);
        if (dossierRepository.existsByFreelancerIdAndPromotionId(user.getId(), promotion.getId())) {
            throw new ApiException(ErrorCode.DOSSIER_ALREADY_EXISTS);
        }
        Dossier dossier = new Dossier();
        dossier.setFreelancerId(user.getId());
        dossier.setPromotionId(promotion.getId());
        dossier.setTradeId(trade.getId());
        return dossierRepository.save(dossier);
    }

    /** A member does not apply again; after PAS_ENCORE, the next promotion is open to them. */
    private void checkCanApply(User user) {
        if (membershipRepository.existsByUserId(user.getId())) {
            throw new ApiException(ErrorCode.ALREADY_MEMBER);
        }
    }

    @Transactional
    public void deleteDraft(Long id, User user) {
        Dossier dossier = editable(id, user);
        proofRepository.findByDossierId(id).forEach(p -> storage.delete(Kind.PROOF, p.getFileName()));
        proofRepository.deleteByDossierId(id);
        dossierRepository.delete(dossier);
    }

    /** Proof of a LINK, VIDEO or TEXT criterion. */
    @Transactional
    public Proof putProof(Long id, Long criterionId, String value, User user) {
        Dossier dossier = editable(id, user);
        Criterion criterion = standardService.get(dossier.getTradeId(), criterionId);
        if (criterion.getProofType() == ProofType.FILE) {
            throw new ApiException(ErrorCode.PROOF_TYPE_MISMATCH);
        }
        String clean = value.trim();
        if (criterion.getProofType() == ProofType.TEXT ? clean.length() > MAX_TEXT : !isWebAddress(clean)) {
            throw new ApiException(ErrorCode.PROOF_VALUE_INVALID);
        }
        Proof proof = proofFor(dossier, criterion);
        String oldFile = proof.getFileName();
        proof.setValue(clean);
        proof.setFileName(null);
        Proof saved = proofRepository.save(proof);
        storage.delete(Kind.PROOF, oldFile);
        return saved;
    }

    /** Proof of a FILE criterion: a PDF or an image. */
    @Transactional
    public Proof uploadProof(Long id, Long criterionId, MultipartFile file, User user) {
        Dossier dossier = editable(id, user);
        Criterion criterion = standardService.get(dossier.getTradeId(), criterionId);
        if (criterion.getProofType() != ProofType.FILE) {
            throw new ApiException(ErrorCode.PROOF_TYPE_MISMATCH);
        }
        String name = storage.storeProof(file);
        Proof proof = proofFor(dossier, criterion);
        String oldFile = proof.getFileName();
        proof.setValue(null);
        proof.setFileName(name);
        Proof saved = proofRepository.save(proof);
        storage.delete(Kind.PROOF, oldFile);
        return saved;
    }

    @Transactional
    public void deleteProof(Long id, Long criterionId, User user) {
        Dossier dossier = editable(id, user);
        proofRepository.findByDossierIdAndCriterionId(dossier.getId(), criterionId).ifPresent(p -> {
            proofRepository.delete(p);
            storage.delete(Kind.PROOF, p.getFileName());
        });
    }

    /** The stored file of a proof, for whoever may read the dossier. */
    public ProofFile proofFile(Long id, Long criterionId, User user) {
        Dossier dossier = readable(id, user);
        Proof proof = proofRepository.findByDossierIdAndCriterionId(dossier.getId(), criterionId)
                .filter(p -> p.getFileName() != null)
                .orElseThrow(() -> new ApiException(ErrorCode.FILE_NOT_FOUND));
        return new ProofFile(proof.getFileName().endsWith(".pdf"), storage.load(Kind.PROOF, proof.getFileName()));
    }

    public record ProofFile(boolean pdf, byte[] bytes) {
    }

    /** BROUILLON -> DEPOSE: every criterion has its proof and the promotion is still open. */
    @Transactional
    public Dossier submit(Long id, User user) {
        Dossier dossier = editable(id, user);
        Promotion promotion = promotionService.get(dossier.getPromotionId());
        if (!promotion.isOpenOn(promotionService.today())) {
            throw new ApiException(ErrorCode.PROMOTION_CLOSED);
        }
        List<Long> given = proofRepository.findByDossierId(id).stream().map(Proof::getCriterionId).toList();
        boolean complete = standardService.criteria(dossier.getTradeId()).stream()
                .allMatch(c -> given.contains(c.getId()));
        if (!complete) {
            throw new ApiException(ErrorCode.DOSSIER_INCOMPLETE);
        }
        dossier.setStatus(DossierStatus.DEPOSE);
        dossier.setSubmittedAt(LocalDateTime.now());
        Dossier saved = dossierRepository.save(dossier);
        events.publishEvent(new AdmissionEvent(saved.getFreelancerId(), "ADMISSION_RECEIVED", saved.getId(),
                promotion.getName()));
        return saved;
    }

    // ---- helpers ----

    /** A draft of the logged-in freelancer. */
    private Dossier editable(Long id, User user) {
        Dossier dossier = get(id);
        if (!dossier.getFreelancerId().equals(user.getId())) {
            throw new ApiException(ErrorCode.DOSSIER_NOT_YOURS);
        }
        if (dossier.getStatus() != DossierStatus.BROUILLON) {
            throw new ApiException(ErrorCode.DOSSIER_NOT_EDITABLE);
        }
        return dossier;
    }

    private Proof proofFor(Dossier dossier, Criterion criterion) {
        Proof proof = proofRepository.findByDossierIdAndCriterionId(dossier.getId(), criterion.getId())
                .orElseGet(Proof::new);
        proof.setDossierId(dossier.getId());
        proof.setCriterionId(criterion.getId());
        proof.setType(criterion.getProofType());
        return proof;
    }

    private static boolean isWebAddress(String value) {
        if (value.length() > MAX_URL) {
            return false;
        }
        try {
            URI uri = new URI(value);
            return ("http".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme()))
                    && uri.getHost() != null;
        } catch (Exception e) {
            return false;
        }
    }
}
