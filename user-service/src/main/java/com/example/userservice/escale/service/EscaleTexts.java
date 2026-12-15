package com.example.userservice.escale.service;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;

/**
 * Cleans the texts of an escale before they are stored. They are kept as plain text
 * (the frontend never renders them as HTML): only invisible control characters are
 * removed, line breaks are normalised, and lengths are checked.
 */
public final class EscaleTexts {

    public static final int REQUEST_MIN = 10;
    public static final int REQUEST_MAX = 200;
    public static final int ANSWER_MIN = 30;
    public static final int ANSWER_MAX = 2000;
    public static final int LESSON_MIN = 15;
    public static final int LESSON_MAX = 1200;

    private EscaleTexts() {
    }

    public static String request(String text) {
        return clean(text, true, REQUEST_MIN, REQUEST_MAX);
    }

    public static String answer(String text) {
        return clean(text, false, ANSWER_MIN, ANSWER_MAX);
    }

    public static String lesson(String text) {
        return clean(text, false, LESSON_MIN, LESSON_MAX);
    }

    /** Optional text of a piece of news: cleaned the same way, null when blank. */
    public static String optional(String text, boolean oneLine, int max) {
        if (text == null || text.isBlank()) {
            return null;
        }
        return clean(text, oneLine, 1, max);
    }

    static String clean(String text, boolean oneLine, int min, int max) {
        if (text == null) {
            throw new ApiException(ErrorCode.ESCALE_TEXT_INVALID);
        }
        String s = text.replace("\r\n", "\n").replace('\r', '\n').replace('\t', ' ');
        StringBuilder out = new StringBuilder(s.length());
        s.codePoints().forEach(cp -> {
            if (cp == '\n') {
                out.append(oneLine ? ' ' : '\n');
            } else if (!Character.isISOControl(cp)) {
                out.appendCodePoint(cp);
            }
        });
        String cleaned = out.toString()
                .replaceAll("[ \\u00A0]{2,}", " ")
                .replaceAll(" *\\n *", "\n")
                .replaceAll("\\n{3,}", "\n\n")
                .strip();
        int length = cleaned.codePointCount(0, cleaned.length());
        if (length < min || length > max) {
            throw new ApiException(ErrorCode.ESCALE_TEXT_INVALID);
        }
        return cleaned;
    }
}
