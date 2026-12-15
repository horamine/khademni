package com.example.userservice.social.service;

import com.example.userservice.entity.Client;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Governorate;
import com.example.userservice.entity.User;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.social.dto.Author;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/** The reader behind the JWT (optional: visitors read the feed) and the authors as the feed shows them. */
@Component
@RequiredArgsConstructor
public class SocialPeople {

    private final UserRepository userRepository;
    private final MembershipRepository membershipRepository;

    /** The signed-in reader, or empty for a visitor. */
    public Optional<User> reader(Authentication authentication) {
        if (authentication == null || authentication instanceof AnonymousAuthenticationToken
                || !authentication.isAuthenticated() || authentication.getName() == null) {
            return Optional.empty();
        }
        return userRepository.findByEmailIgnoreCase(authentication.getName());
    }

    /** The signed-in user; 401 for a visitor (the routes that write are not public anyway). */
    public User current(Authentication authentication) {
        return reader(authentication).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
    }

    public static Long idOf(Optional<User> reader) {
        return reader.map(User::getId).orElse(null);
    }

    /** Authors of several items, with one query for the accounts and one for the memberships. */
    public Map<Long, Author> authors(Collection<Long> ids) {
        var distinct = ids.stream().filter(Objects::nonNull).collect(Collectors.toSet());
        if (distinct.isEmpty()) {
            return Map.of();
        }
        Map<Long, Membership> memberships = membershipRepository.findByUserIdIn(distinct).stream()
                .collect(Collectors.toMap(Membership::getUserId, Function.identity(), (a, b) -> a));
        Map<Long, Author> authors = new HashMap<>();
        for (User user : userRepository.findAllById(distinct)) {
            authors.put(user.getId(), author(user, memberships.get(user.getId())));
        }
        return authors;
    }

    public Author author(Long id) {
        return authors(List.of(id)).get(id);
    }

    static Author author(User user, Membership membership) {
        String headline = null;
        Governorate city = null;
        String photo = null;
        if (user instanceof Freelancer f) {
            headline = f.getJobTitle();
            city = f.getCity();
            photo = f.getPhotoUrl();
        } else if (user instanceof Client c) {
            headline = c.getCompany();
        }
        return new Author(user.getId(), user.getName(), user.getRole(), headline, city, photo,
                membership == null ? null : membership.getAdmittedOn(),
                membership != null && membership.isFounder());
    }
}
