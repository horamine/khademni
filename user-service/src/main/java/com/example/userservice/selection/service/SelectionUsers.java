package com.example.userservice.selection.service;

import com.example.userservice.entity.Role;
import com.example.userservice.entity.User;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/** The account behind the JWT (its subject is the email). */
@Component
@RequiredArgsConstructor
public class SelectionUsers {

    private final UserRepository userRepository;

    public User current(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
    }

    public User get(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
    }

    public String name(Long id) {
        return userRepository.findById(id).map(User::getName).orElse(null);
    }

    public static boolean isAdmin(User user) {
        return user.getRole() == Role.ADMIN;
    }
}
