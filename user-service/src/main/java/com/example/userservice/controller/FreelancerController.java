package com.example.userservice.controller;

import com.example.userservice.dto.FreelancerCard;
import com.example.userservice.dto.FreelancerProfileRequest;
import com.example.userservice.dto.PageResponse;
import com.example.userservice.entity.Governorate;
import com.example.userservice.service.FreelancerSearch;
import com.example.userservice.dto.ProfileCompletion;
import com.example.userservice.dto.RatingSummaryRequest;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.service.FreelancerService;
import com.example.userservice.selection.service.MembershipService;
import com.example.userservice.selection.service.PresentationVideoService;
import org.springframework.beans.BeanUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import com.example.userservice.security.OwnershipGuard;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/freelancers")
@RequiredArgsConstructor
public class FreelancerController {

    private final FreelancerService freelancerService;
    private final OwnershipGuard ownershipGuard;
    private final MembershipService membershipService;
    private final PresentationVideoService presentationVideoService;

    @GetMapping
    public ResponseEntity<List<Freelancer>> getAllFreelancers() {
        return ResponseEntity.ok(freelancerService.getAllFreelancers());
    }

    /**
     * Freelancer list for companies: GET /api/freelancers/search?jobTitle=&city=SFAX&skill=angular
     * &maxRate=300&minRating=4&available=true&sort=rating|rateAsc|rateDesc&page=0&size=12
     */
    @GetMapping("/search")
    public ResponseEntity<PageResponse<FreelancerCard>> search(
            @RequestParam(required = false) String jobTitle,
            @RequestParam(required = false) Governorate city,
            @RequestParam(required = false) String skill,
            @RequestParam(required = false) Integer maxRate,
            @RequestParam(required = false) Double minRating,
            @RequestParam(defaultValue = "false") boolean available,
            @RequestParam(defaultValue = "rating") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        FreelancerSearch search = new FreelancerSearch(jobTitle, city, skill, maxRate, minRating, available, sort);
        return ResponseEntity.ok(freelancerService.search(search, page, size));
    }

    /**
     * Public profile, readable without an account, with the membership (métier, promotion,
     * member number) when the freelancer is a member, and the video of the dossier. Without an account
     * the email is left out, and a portfolio under 80 % is not shown (PROFILE_NOT_PUBLIC).
     */
    @GetMapping("/{id}")
    public ResponseEntity<Freelancer> getFreelancerById(@PathVariable Long id, Authentication authentication) {
        freelancerService.checkReadable(id, authentication);
        Freelancer freelancer = freelancerService.getFreelancerById(id);
        if (authentication == null) {
            // A detached copy: hiding the email must never be saved
            Freelancer copy = new Freelancer();
            BeanUtils.copyProperties(freelancer, copy);
            copy.setEmail(null);
            freelancer = copy;
        }
        freelancer.setMembership(membershipService.find(id).orElse(null));
        freelancer.setPresentationVideo(presentationVideoService.find(id).orElse(null));
        return ResponseEntity.ok(freelancer);
    }

    /** Only the owner of the profile (or an admin) can change it. */
    @PutMapping("/{id}")
    public ResponseEntity<Freelancer> updateFreelancer(@PathVariable Long id,
                                                       @Valid @RequestBody FreelancerProfileRequest request,
                                                       Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        return ResponseEntity.ok(freelancerService.updateFreelancer(id, request));
    }

    @GetMapping("/{id}/profile-complete")
    public ResponseEntity<Boolean> isProfileComplete(@PathVariable Long id) {
        return ResponseEntity.ok(freelancerService.isProfileComplete(id));
    }

    /**
     * Copy of the rating summary, sent by project-service (role SERVICE) after each new rating,
     * so that the freelancer list can filter and sort on the rating.
     */
    @PutMapping("/{id}/rating-summary")
    @PreAuthorize("hasRole('SERVICE')")
    public ResponseEntity<Void> updateRatingSummary(@PathVariable Long id,
                                                    @Valid @RequestBody RatingSummaryRequest request) {
        freelancerService.updateRatingSummary(id, request.getAverage(), request.getCount());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/completion")
    public ResponseEntity<ProfileCompletion> getCompletion(@PathVariable Long id) {
        return ResponseEntity.ok(freelancerService.getCompletion(id));
    }
}
