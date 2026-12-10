package com.freelance.projectservice.security;

import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import org.springframework.security.core.Authentication;

import java.util.Map;

/**
 * Helpers to read the logged-in user from the JWT (see JwtFilter).
 */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static String email(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new ApiException(ErrorCode.UNAUTHENTICATED);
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
        throw new ApiException(ErrorCode.SESSION_INVALID);
    }

    public static boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    public static ApiException forbidden(ErrorCode code) {
        return new ApiException(code);
    }
}
