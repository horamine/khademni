package com.example.userservice.dto;

import com.example.userservice.entity.AvailabilityStatus;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Governorate;

import java.util.List;

/** What the freelancer list shows on a card (no email, no files); member: admitted to Khademni (can be invited). */
public record FreelancerCard(
        Long id,
        String name,
        String jobTitle,
        Governorate city,
        List<String> skills,
        Integer dailyRate,
        AvailabilityStatus availabilityStatus,
        Double ratingAverage,
        int ratingCount,
        String photoUrl,
        boolean member) {

    public static FreelancerCard of(Freelancer f, boolean member) {
        return new FreelancerCard(f.getId(), f.getName(), f.getJobTitle(), f.getCity(),
                f.getSkills() == null ? List.of() : List.copyOf(f.getSkills()),
                f.getDailyRate(), f.getAvailabilityStatus(), f.getRatingAverage(),
                f.getRatingCount() == null ? 0 : f.getRatingCount(), f.getPhotoUrl(), member);
    }
}
