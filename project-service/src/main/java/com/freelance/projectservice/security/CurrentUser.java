package com.freelance.projectservice.security;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/**
 * Helpers to read the logged-in user from the JWT (see JwtFilter).
 */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static String email(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Utilisateur non authentifié.");
        }
        return authentication.getName();
    }

    @SuppressWarnings("unchecked")
    public static Long id(Authentication authentication) {
        if (authentication != null && authentication.getDetails() instanceof Map) {
            Object userId = ((Map<String, Object>) authentication.getDetails()).get("userId");
            if (userId instanceof Number number && number.longValue() > 0) {
                return number.longValue();
            }
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide, veuillez vous reconnecter.");
    }

    public static boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    public static ResponseStatusException forbidden(String message) {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, message);
    }
}
