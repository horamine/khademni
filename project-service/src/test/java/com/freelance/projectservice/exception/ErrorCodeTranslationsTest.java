package com.freelance.projectservice.exception;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The frontend shows ERRORS.<CODE> from its translation files: every code this
 * service can send must be translated in French and in Arabic.
 * Maven runs the tests from the module folder, next to ../frontend.
 */
class ErrorCodeTranslationsTest {

    @ParameterizedTest
    @ValueSource(strings = {"fr", "ar"})
    void everyErrorCodeIsTranslated(String lang) throws IOException {
        Path file = Path.of("..", "frontend", "public", "assets", "i18n", lang + ".json");
        String errors = errorsSection(Files.readString(file, StandardCharsets.UTF_8));

        List<String> missing = Arrays.stream(ErrorCode.values())
                .map(Enum::name)
                .filter(code -> !errors.contains("\"" + code + "\":"))
                .toList();

        assertThat(missing).as("codes missing from ERRORS in %s.json", lang).isEmpty();
    }

    /** The text of the top-level "ERRORS": { ... } object (string values never contain braces). */
    private static String errorsSection(String json) {
        int start = json.indexOf("\"ERRORS\"");
        assertThat(start).as("ERRORS section").isNotNegative();
        int open = json.indexOf('{', start);
        int depth = 0;
        for (int i = open; i < json.length(); i++) {
            char c = json.charAt(i);
            if (c == '{') depth++;
            if (c == '}' && --depth == 0) return json.substring(open, i + 1);
        }
        throw new AssertionError("ERRORS section is not closed");
    }
}
