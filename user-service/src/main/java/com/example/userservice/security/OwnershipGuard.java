package com.example.userservice.security;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Checks that the authenticated user is allowed to modify a given account:
 * only the account owner or an admin can do it.
 */
@Component
@RequiredArgsConstructor
public class OwnershipGuard {

    private final UserRepository userRepository;

    public void checkSelfOrAdmin(Long targetUserId, Authentication authentication) {
        if (isAdmin(authentication)) {
            return;
        }
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
        if (authentication == null || !target.getEmail().equalsIgnoreCase(authentication.getName())) {
            throw new ApiException(ErrorCode.PROFILE_NOT_OWNED);
        }
    }

    public static boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
