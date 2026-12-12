package com.freelance.projectservice.service;

import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.dto.CreateRatingRequest;
import com.freelance.projectservice.dto.FreelancerRatingSummary;
import com.freelance.projectservice.dto.RatingDto;
import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.ContractStatus;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.NotificationType;
import com.freelance.projectservice.entity.Rating;
import com.freelance.projectservice.repository.ContractRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import com.freelance.projectservice.repository.RatingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Reviews of freelancers by companies. Rules:
 * - only after a COMPLETED contract, by the company of that contract;
 * - one review per contract (also enforced by a unique column on contract_id).
 */
@Service
@RequiredArgsConstructor
public class RatingService {

    private final RatingRepository ratingRepository;
    private final ContractRepository contractRepository;
    private final ProjectRepository projectRepository;
    private final UserNameClient userNameClient;
    private final RatingSummaryPublisher summaryPublisher;
    private final NotificationService notificationService;

    public RatingDto createRating(CreateRatingRequest req, Long clientId) {
        Contract contract = contractRepository.findById(req.getContractId())
                .orElseThrow(() -> new ApiException(ErrorCode.CONTRACT_NOT_FOUND));

        if (!contract.getClientId().equals(clientId)) {
            throw new ApiException(ErrorCode.RATING_NOT_ALLOWED);
        }
        if (contract.getStatus() != ContractStatus.COMPLETED) {
            throw new ApiException(ErrorCode.CONTRACT_NOT_COMPLETED);
        }
        if (ratingRepository.findByContractId(req.getContractId()).isPresent()) {
            throw new ApiException(ErrorCode.RATING_ALREADY_EXISTS);
        }
        if (req.getScore() == null || req.getScore() < 1 || req.getScore() > 5) {
            throw new ApiException(ErrorCode.RATING_SCORE_INVALID);
        }

        Rating rating = new Rating();
        rating.setContractId(req.getContractId());
        rating.setClientId(clientId);
        rating.setFreelancerId(contract.getFreelancerId());
        rating.setScore(req.getScore());
        rating.setComment(req.getComment() == null || req.getComment().isBlank() ? null : req.getComment().trim());

        Rating saved;
        try {
            saved = ratingRepository.saveAndFlush(rating);
        } catch (DataIntegrityViolationException e) {
            // Two reviews sent at the same time for the same contract
            throw new ApiException(ErrorCode.RATING_ALREADY_EXISTS);
        }
        summaryPublisher.publishQuietly(getAverageForFreelancer(contract.getFreelancerId()));
        RatingDto dto = toDtos(List.of(saved)).get(0);
        notificationService.notify(contract.getFreelancerId(), NotificationType.NEW_RATING,
                "/freelancers/" + contract.getFreelancerId(), dto.getMissionTitle(), dto.getCompanyName());
        return dto;
    }

    /** Reviews of a freelancer, newest first, with the company name and the mission title. */
    public List<RatingDto> getRatingsForFreelancer(Long freelancerId) {
        return toDtos(ratingRepository.findAllByFreelancerIdOrderByCreatedAtDesc(freelancerId));
    }

    public FreelancerRatingSummary getAverageForFreelancer(Long freelancerId) {
        List<Rating> ratings = ratingRepository.findAllByFreelancerId(freelancerId);
        if (ratings.isEmpty()) {
            return new FreelancerRatingSummary(freelancerId, 0.0, 0);
        }
        double avg = ratings.stream().mapToInt(Rating::getScore).average().orElse(0.0);
        double rounded = Math.round(avg * 10.0) / 10.0;
        return new FreelancerRatingSummary(freelancerId, rounded, ratings.size());
    }

    private List<RatingDto> toDtos(List<Rating> ratings) {
        if (ratings.isEmpty()) {
            return List.of();
        }
        Set<Long> contractIds = ratings.stream().map(Rating::getContractId).collect(Collectors.toSet());
        Map<Long, Long> projectOfContract = contractRepository.findAllById(contractIds).stream()
                .collect(Collectors.toMap(Contract::getId, Contract::getProjectId));
        Map<Long, String> titles = projectRepository.findAllById(Set.copyOf(projectOfContract.values())).stream()
                .collect(Collectors.toMap(Project::getId, Project::getTitle));
        Map<Long, String> companies = userNameClient.companiesOf(
                ratings.stream().map(Rating::getClientId).collect(Collectors.toSet()));

        return ratings.stream().map(r -> {
            RatingDto dto = new RatingDto();
            dto.setId(r.getId());
            dto.setContractId(r.getContractId());
            dto.setClientId(r.getClientId());
            dto.setFreelancerId(r.getFreelancerId());
            dto.setScore(r.getScore());
            dto.setComment(r.getComment());
            dto.setCreatedAt(r.getCreatedAt());
            dto.setCompanyName(companies.get(r.getClientId()));
            Long projectId = projectOfContract.get(r.getContractId());
            dto.setMissionTitle(projectId == null ? null : titles.get(projectId));
            return dto;
        }).collect(Collectors.toList());
    }
}
