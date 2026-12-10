package com.freelance.projectservice.exception;

import org.springframework.web.server.ResponseStatusException;

/** An error with a stable code; GlobalExceptionHandler sends { status, code, message }. */
public class ApiException extends ResponseStatusException {

    private final ErrorCode code;

    public ApiException(ErrorCode code) {
        super(code.status(), code.message());
        this.code = code;
    }

    public ErrorCode getCode() {
        return code;
    }
}
