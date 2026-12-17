package com.example.userservice.exception;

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
    DUPLICATE_VALUE(HttpStatus.CONFLICT, "Cette valeur est déjà utilisée."),
    UNSUPPORTED_MEDIA_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Format de requête non pris en charge."),
    SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Erreur serveur. Veuillez réessayer."),

    // Accounts
    EMAIL_ALREADY_USED(HttpStatus.CONFLICT, "Cet email est déjà utilisé."),
    ADMIN_REGISTRATION_FORBIDDEN(HttpStatus.FORBIDDEN, "Impossible de créer un compte administrateur."),
    BAD_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Email ou mot de passe incorrect."),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "Utilisateur introuvable."),
    CLIENT_NOT_FOUND(HttpStatus.NOT_FOUND, "Client introuvable."),
    FREELANCER_NOT_FOUND(HttpStatus.NOT_FOUND, "Freelancer introuvable."),
    PROFILE_NOT_OWNED(HttpStatus.FORBIDDEN, "Vous ne pouvez modifier que votre propre profil."),
    TOO_MANY_IDS(HttpStatus.BAD_REQUEST, "200 identifiants au maximum."),
    TOO_MANY_EMAILS(HttpStatus.BAD_REQUEST, "500 emails au maximum."),

    // Realisations
    REALISATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Réalisation introuvable."),
    REALISATION_LIMIT_REACHED(HttpStatus.CONFLICT, "6 réalisations au maximum."),
    PROGRESS_KEY_INVALID(HttpStatus.BAD_REQUEST, "Clé de guide invalide."),
    REALISATION_CAPTURES_FULL(HttpStatus.CONFLICT, "3 captures au maximum par réalisation."),
    PROFILE_NOT_PUBLIC(HttpStatus.NOT_FOUND, "Ce profil n'est pas encore public."),

    // Files
    FILE_REQUIRED(HttpStatus.BAD_REQUEST, "Aucun fichier reçu."),
    FILE_NOT_FOUND(HttpStatus.NOT_FOUND, "Fichier introuvable."),
    UPLOAD_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE, "Fichier trop volumineux."),
    IMAGE_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE, "L'image ne doit pas dépasser 2 Mo."),
    IMAGE_TYPE_INVALID(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "L'image doit être au format JPG, PNG ou WebP."),
    IMAGE_UNREADABLE(HttpStatus.BAD_REQUEST, "Image illisible ou trop grande."),
    CV_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE, "Le CV ne doit pas dépasser 5 Mo."),
    CV_TYPE_INVALID(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Le CV doit être un fichier PDF."),
    CV_RESERVED_TO_COMPANIES(HttpStatus.FORBIDDEN, "Le CV n'est visible que par les entreprises."),

    // Selection: métiers
    TRADE_NOT_FOUND(HttpStatus.NOT_FOUND, "Métier introuvable."),
    TRADE_CODE_USED(HttpStatus.CONFLICT, "Ce code de métier est déjà utilisé."),

    // Selection: standard
    CRITERION_NOT_FOUND(HttpStatus.NOT_FOUND, "Critère introuvable."),

    // Selection: promotions
    PROMOTION_NOT_FOUND(HttpStatus.NOT_FOUND, "Promotion introuvable."),
    NO_OPEN_PROMOTION(HttpStatus.NOT_FOUND, "Aucune promotion n'est ouverte en ce moment."),
    PROMOTION_DATES_INVALID(HttpStatus.BAD_REQUEST, "La date de clôture doit être après la date d'ouverture."),
    PROMOTION_NAME_USED(HttpStatus.CONFLICT, "Ce nom de promotion est déjà utilisé."),
    PROMOTION_PERIOD_OVERLAP(HttpStatus.CONFLICT, "Une autre promotion est ouverte sur cette période."),
    PROMOTION_PLACES_INVALID(HttpStatus.BAD_REQUEST, "Chaque métier doit avoir au moins une place."),
    PROMOTION_CLOSED(HttpStatus.CONFLICT, "La promotion de ce dossier est close."),
    CRITERION_IN_USE(HttpStatus.CONFLICT, "Ce critère a déjà des preuves dans des dossiers : il ne peut plus être supprimé."),

    // Selection: dossiers
    FREELANCER_ONLY(HttpStatus.FORBIDDEN, "Réservé aux comptes freelance."),
    TRADE_NOT_IN_PROMOTION(HttpStatus.BAD_REQUEST, "Ce métier n'est pas ouvert dans la promotion en cours."),
    DOSSIER_NOT_FOUND(HttpStatus.NOT_FOUND, "Dossier introuvable."),
    DOSSIER_NOT_YOURS(HttpStatus.FORBIDDEN, "Ce dossier ne vous concerne pas."),
    DOSSIER_ALREADY_EXISTS(HttpStatus.CONFLICT, "Vous avez déjà un dossier dans cette promotion."),
    DOSSIER_NOT_EDITABLE(HttpStatus.CONFLICT, "Ce dossier est déposé : il ne peut plus être modifié."),
    DOSSIER_INCOMPLETE(HttpStatus.BAD_REQUEST, "Chaque critère du standard doit avoir sa preuve avant le dépôt."),
    PROOF_TYPE_MISMATCH(HttpStatus.BAD_REQUEST, "Ce type de preuve ne correspond pas au critère."),
    PROOF_VALUE_INVALID(HttpStatus.BAD_REQUEST, "Preuve invalide : adresse http(s) pour un lien ou une vidéo, 4000 caractères au plus pour un texte."),
    PROOF_FILE_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE, "Le fichier ne doit pas dépasser 5 Mo."),
    PROOF_FILE_TYPE_INVALID(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Le fichier doit être un PDF ou une image JPG, PNG ou WebP."),

    // Selection: examination
    DOSSIER_STATUS_INVALID(HttpStatus.CONFLICT, "Cette action n'est pas possible au statut actuel du dossier."),
    EXAMINERS_COUNT_INVALID(HttpStatus.BAD_REQUEST, "Il faut exactement 2 examinateurs différents."),
    EXAMINER_OWN_DOSSIER(HttpStatus.BAD_REQUEST, "Un candidat ne peut pas examiner son propre dossier."),
    EXAMINER_NOT_ELIGIBLE(HttpStatus.BAD_REQUEST, "L'examinateur doit être un membre admis du même métier, ou un admin."),
    EXAMINERS_LOCKED(HttpStatus.CONFLICT, "Un avis est déjà envoyé : les examinateurs ne peuvent plus changer."),
    NOT_ASSIGNED_EXAMINER(HttpStatus.FORBIDDEN, "Vous n'êtes pas examinateur de ce dossier."),
    REVIEW_INCOMPLETE(HttpStatus.BAD_REQUEST, "Il faut un avis pour chaque critère du standard, et seulement pour eux."),

    // Selection: decision
    REVIEWS_PENDING(HttpStatus.CONFLICT, "Les 2 examinateurs doivent avoir envoyé leur avis avant la décision."),
    PROMOTION_FULL(HttpStatus.CONFLICT, "Toutes les places de ce métier sont prises dans cette promotion."),
    ALREADY_MEMBER(HttpStatus.CONFLICT, "Ce freelance est déjà membre."),

    // Selection: referral
    NOT_A_MEMBER(HttpStatus.FORBIDDEN, "Réservé aux membres admis."),
    REFERRAL_CODE_INVALID(HttpStatus.NOT_FOUND, "Code de parrainage inconnu."),
    REFERRAL_CODE_ALREADY_USED(HttpStatus.CONFLICT, "Ce code de parrainage a déjà été utilisé."),
    ALREADY_SPONSORED(HttpStatus.CONFLICT, "Vous avez déjà un parrain."),
    EXAMINER_IS_SPONSOR(HttpStatus.BAD_REQUEST, "Un parrain ne peut pas examiner le dossier de son filleul."),

    // Selection: members
    MEMBERSHIP_NOT_FOUND(HttpStatus.NOT_FOUND, "Ce freelance n'est pas membre."),

    // Social: feed, follows, offers
    POST_NOT_FOUND(HttpStatus.NOT_FOUND, "Publication introuvable."),
    POST_TOO_LONG(HttpStatus.BAD_REQUEST, "Une publication ne doit pas dépasser 2000 caractères."),
    POST_NOT_YOURS(HttpStatus.FORBIDDEN, "Cette publication ne vous appartient pas."),
    COMMENT_NOT_FOUND(HttpStatus.NOT_FOUND, "Commentaire introuvable."),
    COMMENT_TOO_LONG(HttpStatus.BAD_REQUEST, "Un commentaire ne doit pas dépasser 1000 caractères."),
    COMMENT_NOT_YOURS(HttpStatus.FORBIDDEN, "Ce commentaire ne vous appartient pas."),
    FOLLOW_SELF(HttpStatus.BAD_REQUEST, "Impossible de se suivre soi-même."),
    BANNER_NOT_FOUND(HttpStatus.NOT_FOUND, "Bannière introuvable."),
    BANNER_LIMIT_REACHED(HttpStatus.CONFLICT, "5 bannières à la une au plus : cachez-en une d'abord."),
    OFFER_NOT_FOUND(HttpStatus.NOT_FOUND, "Offre introuvable."),
    OFFER_NOT_YOURS(HttpStatus.FORBIDDEN, "Cette offre ne vous appartient pas."),
    OFFER_LIMIT_REACHED(HttpStatus.CONFLICT, "5 offres au maximum."),
    OFFER_TITLE_INVALID(HttpStatus.BAD_REQUEST, "Le titre d'une offre commence par « Je » (ou « أنا »)."),
    PERIOD_INVALID(HttpStatus.BAD_REQUEST, "Période invalide : 7j, 30j ou 6m.");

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
