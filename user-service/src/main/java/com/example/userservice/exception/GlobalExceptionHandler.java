package com.example.userservice.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Turns every error into a clean JSON response: { status, code, message, timestamp }.
 * "code" is stable (see ErrorCode): the frontend shows its translation;
 * "message" is a French explanation for logs and API users.
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, Object>> handleApi(ApiException ex) {
        return build(ex.getStatusCode(), ex.getCode(), ex.getReason());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleStatus(ResponseStatusException ex) {
        ErrorCode code = ErrorCode.forStatus(ex.getStatusCode().value());
        return build(ex.getStatusCode(), code, ex.getReason() != null ? ex.getReason() : code.message());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(e -> e.getDefaultMessage())
                .distinct()
                .collect(Collectors.joining(" "));
        return build(ErrorCode.VALIDATION_FAILED, message.isBlank() ? null : message);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleUnreadable(HttpMessageNotReadableException ex) {
        return build(ErrorCode.MALFORMED_REQUEST, null);
    }

    /**
     * "/api/users/abc" reaches "/api/users/{id}" and fails to read "abc" as a number:
     * no such resource (404). A bad query parameter (?page=abc) is a bad request (400).
     */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, Object>> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        if (ex.getParameter().hasParameterAnnotation(PathVariable.class)) {
            return build(ErrorCode.NOT_FOUND, null);
        }
        return build(ErrorCode.INVALID_PARAMETER, "Valeur invalide pour le paramètre « " + ex.getName() + " ».");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgument(IllegalArgumentException ex) {
        return build(ErrorCode.INVALID_VALUE, null);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleConflict(DataIntegrityViolationException ex) {
        return build(ErrorCode.DUPLICATE_VALUE, null);
    }

    /** The multipart limit of Spring (spring.servlet.multipart.max-file-size) was exceeded. */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> handleUploadSize(MaxUploadSizeExceededException ex) {
        return build(ErrorCode.UPLOAD_TOO_LARGE, null);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, Object>> handleAccessDenied(AccessDeniedException ex) {
        return build(ErrorCode.ACCESS_DENIED, null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleUnexpected(Exception ex) {
        // Spring web errors (unknown URL, wrong HTTP method...) keep their own status
        if (ex instanceof ErrorResponse errorResponse) {
            HttpStatusCode status = errorResponse.getStatusCode();
            return build(status, ErrorCode.forStatus(status.value()), errorResponse.getBody().getDetail());
        }
        log.error("Unexpected error", ex);
        return build(ErrorCode.SERVER_ERROR, null);
    }

    private ResponseEntity<Map<String, Object>> build(ErrorCode code, String message) {
        return build(code.status(), code, message);
    }

    private ResponseEntity<Map<String, Object>> build(HttpStatusCode status, ErrorCode code, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", status.value());
        body.put("code", code.name());
        body.put("message", message != null ? message : code.message());
        body.put("timestamp", LocalDateTime.now().toString());
        return ResponseEntity.status(status).body(body);
    }
}
