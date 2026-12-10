package com.example.userservice.service;

import com.example.userservice.entity.AvailabilityStatus;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Governorate;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Filters and sort of the freelancer list (GET /api/freelancers/search).
 * Every filter is optional; text filters ignore case.
 */
public record FreelancerSearch(String jobTitle, Governorate city, String skill, Integer maxRate,
                               Double minRating, boolean availableOnly, String sort) {

    public Specification<Freelancer> specification() {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (hasText(jobTitle)) {
                predicates.add(cb.like(cb.lower(root.get("jobTitle")), "%" + escape(jobTitle) + "%", '\\'));
            }
            if (city != null) {
                predicates.add(cb.equal(root.get("city"), city));
            }
            if (hasText(skill)) {
                // Sub-query on the skills table: no join, so no duplicate rows and paging stays right
                Subquery<Long> sub = query.subquery(Long.class);
                Root<Freelancer> inner = sub.from(Freelancer.class);
                Expression<String> innerSkill = inner.join("skills");
                sub.select(inner.get("id")).where(
                        cb.equal(inner.get("id"), root.get("id")),
                        cb.like(cb.lower(innerSkill), "%" + escape(skill) + "%", '\\'));
                predicates.add(cb.exists(sub));
            }
            if (maxRate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("dailyRate"), maxRate));
            }
            if (minRating != null && minRating > 0) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("ratingAverage"), minRating));
            }
            if (availableOnly) {
                predicates.add(cb.equal(root.get("availabilityStatus"), AvailabilityStatus.AVAILABLE));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    /**
     * rating (default): best rated first; rateAsc / rateDesc: by daily rate.
     * Freelancers without a value come last; the id keeps the order stable across pages.
     */
    public Sort toSort() {
        Sort.Order byId = Sort.Order.asc("id");
        return switch (sort == null ? "rating" : sort) {
            case "rateAsc" -> Sort.by(Sort.Order.asc("dailyRate").nullsLast(), byId);
            case "rateDesc" -> Sort.by(Sort.Order.desc("dailyRate").nullsLast(), byId);
            default -> Sort.by(Sort.Order.desc("ratingAverage").nullsLast(),
                    Sort.Order.desc("ratingCount").nullsLast(), byId);
        };
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    /** The text is searched as typed: % and _ are not wildcards. */
    private static String escape(String value) {
        return value.trim().toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
