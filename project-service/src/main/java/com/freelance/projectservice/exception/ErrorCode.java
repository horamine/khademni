package com.freelance.projectservice.exception;

import org.springframework.http.HttpStatus;

/**
 * Every error the service can return. The constant name is the stable code sent to
 * the frontend in the "code" field (ERRORS.<CODE> in fr.json / ar.json); the message
 * stays in French for logs, curl and Swagger. Never rename a constant: add a new one.
 */
public enum ErrorCode {

    // Generic errors, set by GlobalExceptionHandler
    BAD_REQUEST(HttpStatus.BAD_REQUEST, "Requête invalide."),
    VALIDATION_FAILED(HttpStatus.BAD_REQUEST, "Données invalides."),
    MALFORMED_REQUEST(HttpStatus.BAD_REQUEST, "Requête mal formée."),
    INVALID_PARAMETER(HttpStatus.BAD_REQUEST, "Valeur de paramètre invalide."),
    INVALID_VALUE(HttpStatus.BAD_REQUEST, "Valeur invalide."),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Authentification requise."),
    ACCESS_DENIED(HttpStatus.FORBIDDEN, "Vous n'avez pas les droits pour cette action."),
    NOT_FOUND(HttpStatus.NOT_FOUND, "Ressource introuvable."),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "Méthode non autorisée."),
    CONFLICT(HttpStatus.CONFLICT, "Conflit avec l'état actuel."),
    DATA_REJECTED(HttpStatus.CONFLICT, "Données refusées : valeur en double ou trop longue."),
    UNSUPPORTED_MEDIA_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Format de requête non pris en charge."),
    SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Erreur serveur. Veuillez réessayer."),

    // Session
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Utilisateur non authentifié."),
    SESSION_INVALID(HttpStatus.UNAUTHORIZED, "Session invalide, veuillez vous reconnecter."),

    // Projects
    PROJECT_NOT_FOUND(HttpStatus.NOT_FOUND, "Projet introuvable."),
    PROJECT_NOT_OWNED(HttpStatus.FORBIDDEN, "Ce projet ne vous appartient pas."),
    PROJECT_STATUS_INVALID(HttpStatus.BAD_REQUEST,
            "Statut invalide. Valeurs possibles : OPEN, IN_PROGRESS, COMPLETED, CANCELLED, CLOSED."),
    STATUS_REQUIRED(HttpStatus.BAD_REQUEST, "Le statut est obligatoire."),
    PROJECT_DEADLINE_PAST(HttpStatus.BAD_REQUEST, "La date limite ne peut pas être dans le passé."),
    FREELANCER_NOT_FOUND(HttpStatus.NOT_FOUND, "Freelancer introuvable."),

    // Applications
    APPLICATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Candidature introuvable."),
    APPLICATION_STATUS_INVALID(HttpStatus.BAD_REQUEST, "Statut invalide. Valeurs possibles : PENDING, ACCEPTED, REJECTED."),
    APPLICATIONS_NOT_YOURS(HttpStatus.FORBIDDEN, "Vous ne pouvez voir que vos propres candidatures."),
    PROJECT_NOT_OPEN(HttpStatus.BAD_REQUEST, "Ce projet n'accepte plus de candidatures."),
    ALREADY_APPLIED(HttpStatus.CONFLICT, "Vous avez déjà postulé à ce projet."),
    MEMBERSHIP_REQUIRED(HttpStatus.FORBIDDEN, "Seuls les membres admis de Khademni peuvent postuler aux missions."),
    MEMBERSHIP_CHECK_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "Vérification de l'adhésion impossible pour le moment."),

    // Invitations
    INVITEE_NOT_MEMBER(HttpStatus.BAD_REQUEST, "Seuls les membres admis de Khademni peuvent être invités."),
    ALREADY_INVITED(HttpStatus.CONFLICT, "Ce freelance est déjà invité à ce projet."),
    INVITEE_ALREADY_APPLIED(HttpStatus.CONFLICT, "Ce freelance a déjà postulé à ce projet."),
    INVITATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Invitation introuvable."),
    INVITATION_NOT_YOURS(HttpStatus.FORBIDDEN, "Cette invitation ne vous concerne pas."),
    INVITATION_ALREADY_ANSWERED(HttpStatus.CONFLICT, "Vous avez déjà répondu à cette invitation."),

    // Contracts
    CONTRACT_NOT_FOUND(HttpStatus.NOT_FOUND, "Contrat introuvable."),
    CONTRACTS_NOT_YOURS(HttpStatus.FORBIDDEN, "Vous ne pouvez voir que vos propres contrats."),
    CONTRACT_NOT_YOURS(HttpStatus.FORBIDDEN, "Ce contrat ne vous concerne pas."),
    APPLICATION_NOT_ACCEPTED(HttpStatus.BAD_REQUEST, "La candidature doit être acceptée avant de créer un contrat."),
    CONTRACT_ALREADY_EXISTS(HttpStatus.CONFLICT, "Un contrat existe déjà pour cette candidature."),
    CONTRACT_DATES_INVALID(HttpStatus.BAD_REQUEST, "La date de fin doit être après la date de début."),
    CONTRACT_NOT_PENDING(HttpStatus.BAD_REQUEST, "Le contrat n'est pas en attente."),
    CONTRACT_NOT_ACTIVE(HttpStatus.BAD_REQUEST, "Le contrat doit être actif pour être complété."),
    CONTRACT_NOT_CANCELLABLE(HttpStatus.BAD_REQUEST, "Seuls les contrats en attente ou actifs peuvent être annulés."),

    // Ratings
    CONTRACT_NOT_COMPLETED(HttpStatus.BAD_REQUEST, "Le contrat doit être complété pour soumettre une évaluation."),
    RATING_NOT_ALLOWED(HttpStatus.FORBIDDEN, "Seul le client du contrat peut évaluer."),
    RATING_ALREADY_EXISTS(HttpStatus.CONFLICT, "Une évaluation existe déjà pour ce contrat."),
    RATING_SCORE_INVALID(HttpStatus.BAD_REQUEST, "Le score doit être entre 1 et 5."),

    // Conversations
    CONVERSATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Conversation introuvable."),
    CONVERSATION_NOT_YOURS(HttpStatus.FORBIDDEN, "Cette conversation ne vous concerne pas."),
    MESSAGE_EMPTY(HttpStatus.BAD_REQUEST, "Le message est vide."),
    MESSAGE_TOO_LONG(HttpStatus.BAD_REQUEST, "Le message ne doit pas dépasser 2000 caractères."),
    MESSAGE_RATE_LIMITED(HttpStatus.TOO_MANY_REQUESTS, "Trop de messages : 20 par minute au maximum."),
    CONVERSATION_WITH_SELF(HttpStatus.BAD_REQUEST, "Impossible d'ouvrir une conversation avec soi-même."),

    // Notifications
    NOTIFICATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Notification introuvable."),
    NOTIFICATION_TYPE_INVALID(HttpStatus.BAD_REQUEST, "Type de notification non autorisé.");

    private final HttpStatus status;
    private final String message;

    ErrorCode(HttpStatus status, String message) {
        this.status = status;
        this.message = message;
    }

    public HttpStatus status() {
        return status;
    }

    public String message() {
        return message;
    }

    /** Generic code for a status that has no specific one (Spring web errors). */
    public static ErrorCode forStatus(int status) {
        return switch (status) {
            case 400 -> BAD_REQUEST;
            case 401 -> UNAUTHORIZED;
            case 403 -> ACCESS_DENIED;
            case 404 -> NOT_FOUND;
            case 405 -> METHOD_NOT_ALLOWED;
            case 409 -> CONFLICT;
            case 415 -> UNSUPPORTED_MEDIA_TYPE;
            default -> status >= 500 ? SERVER_ERROR : BAD_REQUEST;
        };
    }
}
