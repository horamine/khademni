package com.example.userservice.dto;

import java.util.List;

/**
 * How complete a freelancer's portfolio is: percent (0-100) and the missing items
 * (PHOTO, JOB_TITLE, CITY, BIO, SKILLS, DAILY_RATE, AVAILABILITY, LINKS, CV, and REALISATIONS
 * when there is none or REALISATION_CONTEXT when none is told in full),
 * translated by the frontend as PROFILE_EDIT.MISSING.<ITEM>.
 * From {@link #PUBLIC_THRESHOLD} percent, the profile is public.
 */
public record ProfileCompletion(int percent, List<String> missing, int threshold, boolean publicProfile) {

    public static final int PUBLIC_THRESHOLD = 80;

    public ProfileCompletion(int percent, List<String> missing) {
        this(percent, missing, PUBLIC_THRESHOLD, percent >= PUBLIC_THRESHOLD);
    }
}
