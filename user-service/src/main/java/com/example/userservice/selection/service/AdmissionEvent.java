package com.example.userservice.selection.service;

/**
 * Something the freelancer must know about their admission dossier. Published inside the
 * transaction; the notification leaves only once it is committed.
 * type is a NotificationType of project-service: ADMISSION_RECEIVED, ADMISSION_IN_REVIEW,
 * ADMISSION_ADMITTED or ADMISSION_NOT_YET.
 */
public record AdmissionEvent(Long freelancerId, String type, Long dossierId, String promotionName) {

    /** Page of the dossier in the frontend. */
    public String link() {
        return "/freelancer/selection/dossiers/" + dossierId;
    }
}
