package com.freelance.projectservice.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Every error response carries a stable code next to the status and the French message. */
class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void apiExceptionSendsItsCode() {
        ResponseEntity<Map<String, Object>> response = handler.handleApi(new ApiException(ErrorCode.CONTRACT_DATES_INVALID));

        assertThat(response.getStatusCode()).isEqualTo(ErrorCode.CONTRACT_DATES_INVALID.status());
        assertThat(response.getBody())
                .containsEntry("status", ErrorCode.CONTRACT_DATES_INVALID.status().value())
                .containsEntry("code", "CONTRACT_DATES_INVALID")
                .containsEntry("message", ErrorCode.CONTRACT_DATES_INVALID.message())
                .containsKey("timestamp");
    }

    @Test
    void plainStatusExceptionGetsTheGenericCodeOfItsStatus() {
        ResponseEntity<Map<String, Object>> response =
                handler.handleStatus(new ResponseStatusException(HttpStatus.NOT_FOUND, "Introuvable."));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(response.getBody())
                .containsEntry("code", "NOT_FOUND")
                .containsEntry("message", "Introuvable.");
    }

    @Test
    void accessDeniedAndUnexpectedErrorsHaveCodesToo() {
        assertThat(handler.handleAccessDenied(new AccessDeniedException("no")).getBody())
                .containsEntry("status", 403)
                .containsEntry("code", "ACCESS_DENIED");

        ResponseEntity<Map<String, Object>> response = handler.handleUnexpected(new IllegalStateException("boom"));
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(response.getBody()).containsEntry("code", "SERVER_ERROR");
        assertThat(response.getBody().get("message").toString()).doesNotContain("boom");
    }

    @Test
    void genericCodesFollowTheStatus() {
        assertThat(ErrorCode.forStatus(400)).isEqualTo(ErrorCode.BAD_REQUEST);
        assertThat(ErrorCode.forStatus(401)).isEqualTo(ErrorCode.UNAUTHORIZED);
        assertThat(ErrorCode.forStatus(405)).isEqualTo(ErrorCode.METHOD_NOT_ALLOWED);
        assertThat(ErrorCode.forStatus(502)).isEqualTo(ErrorCode.SERVER_ERROR);
        assertThat(ErrorCode.forStatus(418)).isEqualTo(ErrorCode.BAD_REQUEST);
    }
}
