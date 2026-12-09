package com.example.userservice.security;

import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OwnershipGuardTest {

    private UserRepository userRepository;
    private OwnershipGuard guard;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        guard = new OwnershipGuard(userRepository);
        User owner = new User();
        owner.setId(5L);
        owner.setEmail("yasmine@khademni.test");
        when(userRepository.findById(5L)).thenReturn(Optional.of(owner));
    }

    private static Authentication auth(String email, String role) {
        return new UsernamePasswordAuthenticationToken(email, null, List.of(new SimpleGrantedAuthority(role)));
    }

    @Test
    void ownerCanModifyTheirAccount() {
        assertThatCode(() -> guard.checkSelfOrAdmin(5L, auth("yasmine@khademni.test", "ROLE_CLIENT")))
                .doesNotThrowAnyException();
    }

    @Test
    void emailComparisonIgnoresCase() {
        assertThatCode(() -> guard.checkSelfOrAdmin(5L, auth("Yasmine@Khademni.TEST", "ROLE_CLIENT")))
                .doesNotThrowAnyException();
    }

    @Test
    void anotherUserIsForbidden() {
        assertThatThrownBy(() -> guard.checkSelfOrAdmin(5L, auth("karim@khademni.test", "ROLE_FREELANCER")))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void missingAuthenticationIsForbidden() {
        assertThatThrownBy(() -> guard.checkSelfOrAdmin(5L, null))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void unknownTargetIsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> guard.checkSelfOrAdmin(99L, auth("yasmine@khademni.test", "ROLE_CLIENT")))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void adminCanModifyAnyAccountWithoutLookup() {
        assertThatCode(() -> guard.checkSelfOrAdmin(99L, auth("admin@khademni.com", "ROLE_ADMIN")))
                .doesNotThrowAnyException();
        verify(userRepository, never()).findById(anyLong());
    }

    @Test
    void isAdminReadsTheRole() {
        assertThat(OwnershipGuard.isAdmin(auth("admin@khademni.com", "ROLE_ADMIN"))).isTrue();
        assertThat(OwnershipGuard.isAdmin(auth("yasmine@khademni.test", "ROLE_CLIENT"))).isFalse();
        assertThat(OwnershipGuard.isAdmin(null)).isFalse();
    }
}
