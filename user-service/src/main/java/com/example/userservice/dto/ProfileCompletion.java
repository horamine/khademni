package com.example.userservice.dto;

import java.util.List;

/**
 * How complete a freelancer profile is: percent (0-100) and the missing items
 * (PHOTO, JOB_TITLE, CITY, BIO, SKILLS, DAILY_RATE, AVAILABILITY, LINKS, CV, REALISATIONS),
 * translated by the frontend as PROFILE_EDIT.MISSING.<ITEM>.
 */
public record ProfileCompletion(int percent, List<String> missing) {
}
