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
    NEW_MESSAGE
}
