package com.example.userservice.social.service;

import com.example.userservice.entity.Role;
import com.example.userservice.entity.User;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.social.dto.Author;
import com.example.userservice.social.entity.Follow;
import com.example.userservice.social.entity.Post;
import com.example.userservice.social.repository.FollowRepository;
import com.example.userservice.social.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

/** « + Suivre » and the « À suivre » suggestions. Nobody sees how many people follow whom. */
@Service
@RequiredArgsConstructor
public class FollowService {

    public static final int MAX_SUGGESTIONS = 10;

    private final FollowRepository followRepository;
    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final MembershipRepository membershipRepository;
    private final SocialPeople people;

    public boolean follow(User follower, Long followedId) {
        if (follower.getId().equals(followedId)) {
            throw new ApiException(ErrorCode.FOLLOW_SELF);
        }
        if (!userRepository.existsById(followedId)) {
            throw new ApiException(ErrorCode.USER_NOT_FOUND);
        }
        if (!followRepository.existsByFollowerIdAndFollowedId(follower.getId(), followedId)) {
            try {
                followRepository.save(new Follow(follower.getId(), followedId));
            } catch (DataIntegrityViolationException e) {
                // Followed at the same moment from another tab
            }
        }
        return true;
    }

    public boolean unfollow(User follower, Long followedId) {
        followRepository.deleteByFollowerIdAndFollowedId(follower.getId(), followedId);
        return false;
    }

    /**
     * People to follow: the recent authors of the feed, then the newest members; never the
     * reader, the people they already follow, nor the admins.
     */
    public List<Author> suggestions(Optional<User> reader, Integer size) {
        int limit = size == null ? 3 : Math.max(1, Math.min(size, MAX_SUGGESTIONS));
        Long readerId = SocialPeople.idOf(reader);
        Set<Long> excluded = new HashSet<>();
        if (readerId != null) {
            excluded.add(readerId);
            excluded.addAll(followRepository.followedBy(readerId));
        }
        Set<Long> candidates = new LinkedHashSet<>();
        postRepository.page(null, PageRequest.of(0, 50)).stream().map(Post::getAuthorId).forEach(candidates::add);
        membershipRepository.findAll(PageRequest.of(0, 50, Sort.by(Sort.Direction.DESC, "admittedOn", "id")))
                .map(Membership::getUserId).forEach(candidates::add);
        candidates.removeAll(excluded);

        Map<Long, Author> authors = people.authors(candidates);
        return candidates.stream()
                .map(authors::get)
                .filter(Objects::nonNull)
                .filter(a -> a.role() != Role.ADMIN)
                .limit(limit)
                .toList();
    }
}
