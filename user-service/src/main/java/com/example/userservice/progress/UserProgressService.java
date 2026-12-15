package com.example.userservice.progress;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.regex.Pattern;

/** What each user has already seen of the guidance: a list of short keys, written once. */
@Service
@RequiredArgsConstructor
public class UserProgressService {

    /** "tour.freelancer-dashboard", "checklist.shortlist": lower case, digits, dots and dashes. */
    static final Pattern KEY = Pattern.compile("^[a-z0-9][a-z0-9.-]{0,63}$");
    /** Far more than the pages and steps of the guide: a ceiling, not a feature. */
    static final int MAX_KEYS = 100;

    private final UserProgressRepository repository;

    public List<String> keys(Long userId) {
        return repository.findByUserIdOrderByIdAsc(userId).stream().map(UserProgress::getProgressKey).toList();
    }

    /** Idempotent: marking a key twice changes nothing. */
    public List<String> mark(Long userId, String key) {
        if (key == null || !KEY.matcher(key).matches()) {
            throw new ApiException(ErrorCode.PROGRESS_KEY_INVALID);
        }
        if (!repository.existsByUserIdAndProgressKey(userId, key)) {
            if (repository.findByUserIdOrderByIdAsc(userId).size() >= MAX_KEYS) {
                throw new ApiException(ErrorCode.PROGRESS_KEY_INVALID);
            }
            try {
                repository.save(new UserProgress(userId, key));
            } catch (DataIntegrityViolationException alreadyThere) {
                // Two tabs marked the same key at once: the other one won, which is the same result
            }
        }
        return keys(userId);
    }
}
