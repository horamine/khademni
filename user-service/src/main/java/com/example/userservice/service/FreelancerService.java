package com.example.userservice.service;

import com.example.userservice.dto.FreelancerCard;
import com.example.userservice.dto.FreelancerProfileRequest;
import com.example.userservice.dto.PageResponse;
import com.example.userservice.dto.ProfileCompletion;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Realisation;
import com.example.userservice.repository.FreelancerRepository;
import com.example.userservice.repository.RealisationRepository;
import lombok.RequiredArgsConstructor;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FreelancerService {

    private final FreelancerRepository freelancerRepository;
    private final MembershipRepository membershipRepository;
    private final RealisationRepository realisationRepository;

    public List<Freelancer> getAllFreelancers() {
        return freelancerRepository.findAll();
    }

    /** Server-side filtered, sorted and paged list (size 1 to 48). */
    public PageResponse<FreelancerCard> search(FreelancerSearch search, int page, int size) {
        PageRequest request = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 48), search.toSort());
        Page<Freelancer> found = freelancerRepository.findAll(search.specification(), request);
        Set<Long> members = membershipRepository.findByUserIdIn(found.map(Freelancer::getId).getContent()).stream()
                .map(Membership::getUserId).collect(Collectors.toSet());
        return PageResponse.of(found, f -> FreelancerCard.of(f, members.contains(f.getId())));
    }

    public Freelancer getFreelancerById(Long id) {
        return freelancerRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.FREELANCER_NOT_FOUND));
    }

    /** Applies the editable fields; the caller has checked the owner (or admin). */
    public Freelancer updateFreelancer(Long id, FreelancerProfileRequest req) {
        Freelancer freelancer = getFreelancerById(id);
        freelancer.setName(req.getName().trim());
        freelancer.setBio(blankToNull(req.getBio()));
        freelancer.setCity(req.getCity());
        freelancer.setJobTitle(blankToNull(req.getJobTitle()));
        freelancer.setSkills(cleanSkills(req.getSkills()));
        freelancer.setDailyRate(req.getDailyRate());
        freelancer.setAvailabilityStatus(req.getAvailabilityStatus());
        if (req.getExperienceYears() != null) {
            freelancer.setExperienceYears(req.getExperienceYears());
        }
        if (req.getAvailability() != null) {
            freelancer.setAvailability(req.getAvailability());
        }
        freelancer.setGithubUrl(blankToNull(req.getGithubUrl()));
        freelancer.setBehanceUrl(blankToNull(req.getBehanceUrl()));
        freelancer.setLinkedinUrl(blankToNull(req.getLinkedinUrl()));
        freelancer.setWebsiteUrl(blankToNull(req.getWebsiteUrl()));
        freelancer.setProfileComplete(completion(freelancer).percent() == 100);
        return freelancerRepository.save(freelancer);
    }

    public void updateRatingSummary(Long id, double average, int count) {
        Freelancer freelancer = getFreelancerById(id);
        freelancer.setRatingAverage(count == 0 ? null : Math.round(average * 10.0) / 10.0);
        freelancer.setRatingCount(count);
        freelancerRepository.save(freelancer);
    }

    public boolean isProfileComplete(Long id) {
        Freelancer freelancer = getFreelancerById(id);
        return freelancer.isProfileComplete();
    }

    public ProfileCompletion getCompletion(Long id) {
        return completion(getFreelancerById(id));
    }

    /** The profile is public (readable without an account) from 80 % of the portfolio. */
    public boolean isPublic(Freelancer freelancer) {
        return completion(freelancer).publicProfile();
    }

    /** Without an account, a portfolio under 80 % is not shown: PROFILE_NOT_PUBLIC. */
    public void checkReadable(Long id, org.springframework.security.core.Authentication authentication) {
        if (authentication == null && !isPublic(getFreelancerById(id))) {
            throw new ApiException(ErrorCode.PROFILE_NOT_PUBLIC);
        }
    }

    /** Each item weighs the same; the list says what is left to fill in. */
    ProfileCompletion completion(Freelancer f) {
        List<String> missing = new ArrayList<>();
        if (f.getPhotoFile() == null) missing.add("PHOTO");
        if (f.getJobTitle() == null) missing.add("JOB_TITLE");
        if (f.getCity() == null) missing.add("CITY");
        if (f.getBio() == null) missing.add("BIO");
        if (f.getSkills() == null || f.getSkills().isEmpty()) missing.add("SKILLS");
        if (f.getDailyRate() == null || f.getDailyRate() == 0) missing.add("DAILY_RATE");
        if (f.getAvailabilityStatus() == null) missing.add("AVAILABILITY");
        if (f.getGithubUrl() == null && f.getBehanceUrl() == null
                && f.getLinkedinUrl() == null && f.getWebsiteUrl() == null) missing.add("LINKS");
        List<Realisation> realisations = f.getId() == null ? List.of()
                : realisationRepository.findByFreelancerIdOrderByCreatedAtAsc(f.getId());
        if (realisations.isEmpty()) {
            missing.add("REALISATIONS");
        } else if (realisations.stream().noneMatch(Realisation::isContextComplete)) {
            // A title alone says little: objective, what was done, result and a screenshot
            missing.add("REALISATION_CONTEXT");
        }
        if (f.getCvFile() == null) missing.add("CV");
        int total = 10;
        int percent = Math.round(100f * (total - missing.size()) / total);
        return new ProfileCompletion(percent, missing);
    }

    private static List<String> cleanSkills(List<String> skills) {
        if (skills == null) {
            return new ArrayList<>();
        }
        return new ArrayList<>(skills.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(java.util.stream.Collectors.toCollection(LinkedHashSet::new)));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
