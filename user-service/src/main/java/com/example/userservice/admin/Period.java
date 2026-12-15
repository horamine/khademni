package com.example.userservice.admin;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;

import java.time.LocalDate;

/** Period of the live dashboard: 7 days, 30 days or 6 months, ending today (day of Tunis). */
public enum Period {
    SEVEN_DAYS("7j"), THIRTY_DAYS("30j"), SIX_MONTHS("6m");

    private final String code;

    Period(String code) {
        this.code = code;
    }

    public String code() {
        return code;
    }

    /** First day of the period, today included in it. */
    public LocalDate firstDay(LocalDate today) {
        return switch (this) {
            case SEVEN_DAYS -> today.minusDays(6);
            case THIRTY_DAYS -> today.minusDays(29);
            case SIX_MONTHS -> today.minusMonths(6).plusDays(1);
        };
    }

    public static Period of(String code) {
        for (Period p : values()) {
            if (p.code.equalsIgnoreCase(code)) return p;
        }
        throw new ApiException(ErrorCode.PERIOD_INVALID);
    }
}
