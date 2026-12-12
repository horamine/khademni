package com.freelance.projectservice.service;

import com.freelance.projectservice.dto.CreateRatingRequest;
import com.freelance.projectservice.dto.FreelancerRatingSummary;
import com.freelance.projectservice.dto.RatingDto;
import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.ContractStatus;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.Rating;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.repository.ContractRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import com.freelance.projectservice.repository.RatingRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RatingServiceTest {

    private static final long CLIENT_ID = 6L;
    private static final long FREELANCER_ID = 7L;

    private RatingRepository ratingRepository;
    private RatingSummaryPublisher publisher;
    private NotificationService notificationService;
    private RatingService service;
    private Contract contract;

    @BeforeEach
    void setUp() {
        ratingRepository = mock(RatingRepository.class);
        ContractRepository contractRepository = mock(ContractRepository.class);
        ProjectRepository projectRepository = mock(ProjectRepository.class);
        UserNameClient userNameClient = mock(UserNameClient.class);
        publisher = mock(RatingSummaryPublisher.class);
        notificationService = mock(NotificationService.class);
        service = new RatingService(ratingRepository, contractRepository, projectRepository, userNameClient, publisher,
                notificationService);

        contract = new Contract();
        contract.setId(20L);
        contract.setProjectId(4L);
        contract.setClientId(CLIENT_ID);
        contract.setFreelancerId(FREELANCER_ID);
        contract.setStatus(ContractStatus.COMPLETED);

        Project project = new Project();
        project.setId(4L);
        project.setTitle("Site vitrine pour une pâtisserie");

        when(contractRepository.findById(20L)).thenReturn(Optional.of(contract));
        when(contractRepository.findAllById(any())).thenReturn(List.of(contract));
        when(projectRepository.findAllById(any())).thenReturn(List.of(project));
        when(userNameClient.companiesOf(anyCollection())).thenReturn(Map.of(CLIENT_ID, "Sfax Digital"));
        when(ratingRepository.findByContractId(20L)).thenReturn(Optional.empty());
        when(ratingRepository.saveAndFlush(any(Rating.class))).thenAnswer(inv -> {
            Rating r = inv.getArgument(0);
            r.setId(1L);
            r.setCreatedAt(LocalDateTime.now());
            return r;
        });
    }

    private static CreateRatingRequest request(int score) {
        CreateRatingRequest req = new CreateRatingRequest();
        req.setContractId(20L);
        req.setScore(score);
        req.setComment("Travail soigné, livré à temps.");
        return req;
    }

    private static ErrorCode codeOf(Throwable t) {
        assertThat(t).isInstanceOf(ApiException.class);
        return ((ApiException) t).getCode();
    }

    @Test
    void theCompanyReviewsACompletedContract() {
        when(ratingRepository.findAllByFreelancerId(FREELANCER_ID)).thenReturn(List.of(rating(4), rating(5)));

        RatingDto dto = service.createRating(request(5), CLIENT_ID);

        assertThat(dto.getFreelancerId()).isEqualTo(FREELANCER_ID);
        assertThat(dto.getCompanyName()).isEqualTo("Sfax Digital");
        assertThat(dto.getMissionTitle()).isEqualTo("Site vitrine pour une pâtisserie");
        ArgumentCaptor<FreelancerRatingSummary> summary = ArgumentCaptor.forClass(FreelancerRatingSummary.class);
        verify(publisher).publishQuietly(summary.capture());
        assertThat(summary.getValue().getAverageScore()).isEqualTo(4.5);
        assertThat(summary.getValue().getTotalRatings()).isEqualTo(2);
    }

    @Test
    void noReviewBeforeTheContractIsCompleted() {
        for (ContractStatus status : List.of(ContractStatus.PENDING, ContractStatus.ACTIVE, ContractStatus.CANCELLED)) {
            contract.setStatus(status);
            assertThat(codeOf(catchThrowable(() -> service.createRating(request(5), CLIENT_ID))))
                    .isEqualTo(ErrorCode.CONTRACT_NOT_COMPLETED);
        }
        verify(ratingRepository, never()).saveAndFlush(any());
    }

    @Test
    void onlyOneReviewPerContract() {
        when(ratingRepository.findByContractId(20L)).thenReturn(Optional.of(rating(3)));
        assertThat(codeOf(catchThrowable(() -> service.createRating(request(5), CLIENT_ID))))
                .isEqualTo(ErrorCode.RATING_ALREADY_EXISTS);
        verify(ratingRepository, never()).saveAndFlush(any());
    }

    @Test
    void twoReviewsAtTheSameTimeStillGiveOne() {
        when(ratingRepository.saveAndFlush(any(Rating.class)))
                .thenThrow(new DataIntegrityViolationException("uk_ratings_contract_id"));
        assertThat(codeOf(catchThrowable(() -> service.createRating(request(5), CLIENT_ID))))
                .isEqualTo(ErrorCode.RATING_ALREADY_EXISTS);
        verify(publisher, never()).publishQuietly(any());
    }

    @Test
    void anotherCompanyCannotReviewTheContract() {
        assertThat(codeOf(catchThrowable(() -> service.createRating(request(5), 99L))))
                .isEqualTo(ErrorCode.RATING_NOT_ALLOWED);
    }

    @Test
    void reviewsShowCompanyAndMission() {
        when(ratingRepository.findAllByFreelancerIdOrderByCreatedAtDesc(FREELANCER_ID)).thenReturn(List.of(rating(4)));
        List<RatingDto> reviews = service.getRatingsForFreelancer(FREELANCER_ID);
        assertThat(reviews).singleElement().satisfies(r -> {
            assertThat(r.getCompanyName()).isEqualTo("Sfax Digital");
            assertThat(r.getMissionTitle()).isEqualTo("Site vitrine pour une pâtisserie");
            assertThat(r.getScore()).isEqualTo(4);
        });
    }

    private Rating rating(int score) {
        Rating r = new Rating();
        r.setContractId(20L);
        r.setClientId(CLIENT_ID);
        r.setFreelancerId(FREELANCER_ID);
        r.setScore(score);
        r.setCreatedAt(LocalDateTime.now());
        return r;
    }
}
