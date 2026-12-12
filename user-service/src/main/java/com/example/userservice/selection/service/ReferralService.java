package com.example.userservice.selection.service;

import com.example.userservice.entity.Role;
import com.example.userservice.entity.User;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.selection.dto.ReferralCodeView;
import com.example.userservice.selection.dto.SponsorshipView;
import com.example.userservice.selection.entity.ReferralCode;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.ReferralCodeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/** Referral: each member gets 3 single-use codes; a code makes a freelancer "parrainé", nothing more. */
@Service
@RequiredArgsConstructor
public class ReferralService {

    public static final int CODES_PER_MEMBER = 3;
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final ReferralCodeRepository referralCodeRepository;
    private final MembershipRepository membershipRepository;
    private final SelectionUsers users;

    /** Gives the member their 3 codes (once). */
    @Transactional
    public void issue(Long memberId) {
        for (long n = referralCodeRepository.countBySponsorId(memberId); n < CODES_PER_MEMBER; n++) {
            ReferralCode code = new ReferralCode();
            code.setSponsorId(memberId);
            code.setCode(newCode());
            referralCodeRepository.save(code);
        }
    }

    /** The codes of the logged-in member (founders get theirs the first time they look). */
    @Transactional
    public List<ReferralCodeView> mine(User user) {
        if (!membershipRepository.existsByUserId(user.getId())) {
            throw new ApiException(ErrorCode.NOT_A_MEMBER);
        }
        issue(user.getId());
        return referralCodeRepository.findBySponsorIdOrderByIdAsc(user.getId()).stream()
                .map(c -> new ReferralCodeView(c.getCode(), c.getUsedById() != null,
                        c.getUsedById() == null ? null : users.name(c.getUsedById()), c.getUsedAt()))
                .toList();
    }

    /** A freelancer who is not a member uses a code: they become "parrainé" (one sponsor at most). */
    @Transactional
    public SponsorshipView redeem(String rawCode, User user) {
        if (user.getRole() != Role.FREELANCER) {
            throw new ApiException(ErrorCode.FREELANCER_ONLY);
        }
        if (membershipRepository.existsByUserId(user.getId())) {
            throw new ApiException(ErrorCode.ALREADY_MEMBER);
        }
        if (referralCodeRepository.existsByUsedById(user.getId())) {
            throw new ApiException(ErrorCode.ALREADY_SPONSORED);
        }
        ReferralCode code = referralCodeRepository.findByCode(normalize(rawCode))
                .orElseThrow(() -> new ApiException(ErrorCode.REFERRAL_CODE_INVALID));
        if (code.getUsedById() != null
                || referralCodeRepository.use(code.getId(), user.getId(), LocalDateTime.now()) == 0) {
            throw new ApiException(ErrorCode.REFERRAL_CODE_ALREADY_USED);
        }
        return new SponsorshipView(true, users.name(code.getSponsorId()));
    }

    public SponsorshipView sponsorship(User user) {
        return sponsorOf(user.getId())
                .map(id -> new SponsorshipView(true, users.name(id)))
                .orElse(new SponsorshipView(false, null));
    }

    /** Id of the member who sponsored this freelancer, if any. */
    public Optional<Long> sponsorOf(Long userId) {
        return referralCodeRepository.findByUsedById(userId).map(ReferralCode::getSponsorId);
    }

    private String newCode() {
        String code;
        do {
            StringBuilder sb = new StringBuilder(9);
            for (int i = 0; i < 8; i++) {
                if (i == 4) sb.append('-');
                sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
            }
            code = sb.toString();
        } while (referralCodeRepository.existsByCode(code));
        return code;
    }

    /** "k7qm x2pd", "K7QMX2PD" and "K7QM-X2PD" are the same code. */
    static String normalize(String raw) {
        String compact = raw.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
        return compact.length() == 8 ? compact.substring(0, 4) + "-" + compact.substring(4) : compact;
    }
}
