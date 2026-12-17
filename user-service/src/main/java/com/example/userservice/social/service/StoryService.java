package com.example.userservice.social.service;

import com.example.userservice.entity.Role;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.social.dto.Author;
import com.example.userservice.social.dto.StoryView;
import com.example.userservice.social.repository.FollowRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * The stories of the home page: freelancers and companies who used Khademni in the last 24 hours,
 * the people the reader follows first, then the most recent. Never the reader, never an admin.
 */
@Service
@RequiredArgsConstructor
public class StoryService {

    public static final Duration WINDOW = Duration.ofHours(24);
    public static final int MAX = 20;

    private final UserRepository userRepository;
    private final FollowRepository followRepository;
    private final SocialPeople people;

    public List<StoryView> stories(User reader) {
        LocalDateTime since = LocalDateTime.now().minus(WINDOW);
        List<User> active = userRepository.findByLastActiveAtGreaterThanEqualAndRoleInOrderByLastActiveAtDesc(
                        since, List.of(Role.FREELANCER, Role.CLIENT), PageRequest.of(0, MAX + 1)).stream()
                .filter(u -> !u.getId().equals(reader.getId()))
                .limit(MAX)
                .toList();
        if (active.isEmpty()) {
            return List.of();
        }
        Set<Long> followed = new HashSet<>(followRepository.followedBy(reader.getId()));
        Map<Long, Author> authors = people.authors(active.stream().map(User::getId).toList());
        return active.stream()
                .map(u -> new StoryView(authors.get(u.getId()), u.getLastActiveAt(), followed.contains(u.getId())))
                .sorted(Comparator.comparing(StoryView::following).reversed())
                .toList();
    }
}
