package com.freelance.projectservice.entity;

/** The frontend shows NOTIFICATIONS.TYPES.<TYPE>, filled with the title and the name. */
public enum NotificationType {
    /** To the company: a freelancer applied to its project. */
    NEW_APPLICATION,
    /** To the freelancer. */
    APPLICATION_ACCEPTED,
    APPLICATION_REJECTED,
    /** To the freelancer: a company proposes a contract. */
    CONTRACT_PROPOSED,
    /** To the company: the freelancer accepted the contract. */
    CONTRACT_ACCEPTED,
    /** To the freelancer: the company marked the mission as finished. */
    CONTRACT_COMPLETED,
    /** To the freelancer: the company left a review. */
    NEW_RATING,
    /** To the other participant of a conversation (one unread notification per conversation). */
    NEW_MESSAGE,
    /** To the freelancer: a company invites them to one of its projects. */
    INVITATION_RECEIVED,
    /** To the company: the freelancer accepted (an application was created). */
    INVITATION_ACCEPTED,
    /** To the company: the freelancer declined. */
    INVITATION_DECLINED,
    /** To the freelancer, sent by user-service: their admission dossier was received (deposited). */
    ADMISSION_RECEIVED,
    /** To the freelancer: 2 examiners are examining the dossier. */
    ADMISSION_IN_REVIEW,
    /** To the freelancer: decision ADMIS. */
    ADMISSION_ADMITTED,
    /** To the freelancer: decision PAS_ENCORE (the comments per criterion are in the dossier). */
    ADMISSION_NOT_YET;

    /** The types another service may create through POST /api/notifications/internal. */
    public boolean isAdmission() {
        return name().startsWith("ADMISSION_");
    }
}
