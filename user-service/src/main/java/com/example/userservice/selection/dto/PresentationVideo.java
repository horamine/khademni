package com.example.userservice.selection.dto;

/**
 * The video given in the admission dossier, shown again on the profile:
 * its link and the criterion it answered (in French and in Arabic).
 */
public record PresentationVideo(String url, String criterionFr, String criterionAr) {
}
