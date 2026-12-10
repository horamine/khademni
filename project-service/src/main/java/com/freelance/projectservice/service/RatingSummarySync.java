package com.freelance.projectservice.service;

import com.freelance.projectservice.repository.RatingRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * At startup, sends the rating summary of every rated freelancer to user-service, so that
 * ratings given before this copy existed (or while user-service was down) are counted.
 * Runs in the background and retries every 20 s while user-service is starting.
 */
@Slf4j
@Component
@Profile("!test")
public class RatingSummarySync implements ApplicationRunner {

    private static final int MAX_ATTEMPTS = 30;
    private static final long RETRY_SECONDS = 20;

    private final RatingRepository ratingRepository;
    private final RatingService ratingService;
    private final RatingSummaryPublisher publisher;

    private int attempts;
    private ScheduledExecutorService executor;

    public RatingSummarySync(RatingRepository ratingRepository, RatingService ratingService,
                             RatingSummaryPublisher publisher) {
        this.ratingRepository = ratingRepository;
        this.ratingService = ratingService;
        this.publisher = publisher;
    }

    @Override
    public void run(ApplicationArguments args) {
        executor = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread thread = new Thread(r, "rating-summary-sync");
            thread.setDaemon(true);
            return thread;
        });
        executor.schedule(this::attempt, 5, TimeUnit.SECONDS);
    }

    private void attempt() {
        attempts++;
        try {
            List<Long> freelancerIds = ratingRepository.findDistinctFreelancerIds();
            for (Long id : freelancerIds) {
                publisher.publish(ratingService.getAverageForFreelancer(id));
            }
            log.info("Rating summaries sent to user-service for {} freelancer(s)", freelancerIds.size());
            executor.shutdown();
        } catch (Exception e) {
            if (attempts >= MAX_ATTEMPTS) {
                log.error("Rating summary sync gave up after {} attempts: {}", attempts, e.toString());
                executor.shutdown();
            } else {
                log.info("Rating summary sync: user-service not ready ({}), retry in {} s", e.toString(), RETRY_SECONDS);
                executor.schedule(this::attempt, RETRY_SECONDS, TimeUnit.SECONDS);
            }
        }
    }
}
