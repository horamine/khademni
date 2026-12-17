package com.example.userservice.social.service;

import com.example.userservice.entity.User;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.selection.service.SelectionUsers;
import com.example.userservice.social.dto.Author;
import com.example.userservice.social.dto.CommentView;
import com.example.userservice.social.dto.FeedPage;
import com.example.userservice.social.dto.PostView;
import com.example.userservice.social.entity.Post;
import com.example.userservice.social.entity.PostComment;
import com.example.userservice.social.entity.PostLike;
import com.example.userservice.social.entity.PostReport;
import com.example.userservice.social.repository.FollowRepository;
import com.example.userservice.social.repository.PostCommentRepository;
import com.example.userservice.social.repository.PostLikeRepository;
import com.example.userservice.social.repository.PostReportRepository;
import com.example.userservice.social.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * The feed (« Fil d'actualité »). Everybody reads it, visitors included; only signed-in
 * people publish, like, comment and report. No figure is ever sent: no count of likes,
 * comments nor followers.
 */
@Service
@RequiredArgsConstructor
public class FeedService {

    public static final int DEFAULT_PAGE = 10;
    public static final int MAX_PAGE = 30;
    /** Comments shown under a publication in the feed; the others are loaded on demand. */
    public static final int COMMENTS_SHOWN = 3;

    private final PostRepository postRepository;
    private final PostLikeRepository likeRepository;
    private final PostCommentRepository commentRepository;
    private final PostReportRepository reportRepository;
    private final FollowRepository followRepository;
    private final SocialPeople people;

    public FeedPage page(Long before, Integer size, Optional<User> reader) {
        return page(before, size, reader, false);
    }

    /**
     * following: only the publications of the people the reader follows (« Abonnements »).
     * Empty for a visitor or for someone who follows nobody yet.
     */
    public FeedPage page(Long before, Integer size, Optional<User> reader, boolean following) {
        int limit = size == null ? DEFAULT_PAGE : Math.max(1, Math.min(size, MAX_PAGE));
        List<Post> posts;
        if (following) {
            List<Long> followed = reader.map(u -> followRepository.followedBy(u.getId())).orElse(List.of());
            if (followed.isEmpty()) {
                return new FeedPage(List.of(), false);
            }
            posts = postRepository.pageOf(followed, before, PageRequest.of(0, limit + 1));
        } else {
            posts = postRepository.page(before, PageRequest.of(0, limit + 1));
        }
        boolean hasMore = posts.size() > limit;
        List<Post> shown = hasMore ? posts.subList(0, limit) : posts;
        return new FeedPage(views(shown, reader), hasMore);
    }

    @Transactional
    public PostView publish(String content, User author) {
        Post post = new Post();
        post.setAuthorId(author.getId());
        post.setContent(clean(content, Post.MAX_LENGTH, ErrorCode.POST_TOO_LONG));
        return views(List.of(postRepository.save(post)), Optional.of(author)).get(0);
    }

    /** The author, or an admin (moderation), deletes a publication with its comments, likes and reports. */
    @Transactional
    public void delete(Long postId, User user) {
        Post post = get(postId);
        if (!post.getAuthorId().equals(user.getId()) && !SelectionUsers.isAdmin(user)) {
            throw new ApiException(ErrorCode.POST_NOT_YOURS);
        }
        commentRepository.deleteByPostId(postId);
        likeRepository.deleteByPostId(postId);
        reportRepository.deleteByPostId(postId);
        postRepository.delete(post);
    }

    public boolean like(Long postId, User user) {
        get(postId);
        if (!likeRepository.existsByPostIdAndUserId(postId, user.getId())) {
            try {
                likeRepository.save(new PostLike(postId, user.getId()));
            } catch (DataIntegrityViolationException e) {
                // Liked at the same moment from another tab: already done
            }
        }
        return true;
    }

    public boolean unlike(Long postId, User user) {
        get(postId);
        likeRepository.deleteByPostIdAndUserId(postId, user.getId());
        return false;
    }

    public List<CommentView> comments(Long postId, Optional<User> reader) {
        get(postId);
        List<PostComment> comments = commentRepository.findByPostIdOrderByIdAsc(postId);
        Map<Long, Author> authors = people.authors(comments.stream().map(PostComment::getAuthorId).toList());
        Long readerId = SocialPeople.idOf(reader);
        return comments.stream().map(c -> comment(c, authors, readerId)).toList();
    }

    public CommentView comment(Long postId, String content, User author) {
        get(postId);
        PostComment comment = new PostComment();
        comment.setPostId(postId);
        comment.setAuthorId(author.getId());
        comment.setContent(clean(content, PostComment.MAX_LENGTH, ErrorCode.COMMENT_TOO_LONG));
        PostComment saved = commentRepository.save(comment);
        return comment(saved, people.authors(List.of(author.getId())), author.getId());
    }

    public void deleteComment(Long postId, Long commentId, User user) {
        PostComment comment = commentRepository.findById(commentId)
                .filter(c -> c.getPostId().equals(postId))
                .orElseThrow(() -> new ApiException(ErrorCode.COMMENT_NOT_FOUND));
        if (!comment.getAuthorId().equals(user.getId()) && !SelectionUsers.isAdmin(user)) {
            throw new ApiException(ErrorCode.COMMENT_NOT_YOURS);
        }
        commentRepository.delete(comment);
    }

    /** « Signaler »: once per person; reporting again changes nothing. */
    public void report(Long postId, User user) {
        Post post = get(postId);
        if (post.getAuthorId().equals(user.getId())
                || reportRepository.existsByPostIdAndReporterId(postId, user.getId())) {
            return;
        }
        try {
            reportRepository.save(new PostReport(postId, user.getId()));
        } catch (DataIntegrityViolationException e) {
            // Reported at the same moment from another tab
        }
    }

    private Post get(Long postId) {
        return postRepository.findById(postId).orElseThrow(() -> new ApiException(ErrorCode.POST_NOT_FOUND));
    }

    private static String clean(String content, int max, ErrorCode tooLong) {
        String text = content == null ? "" : content.strip();
        if (text.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED);
        }
        if (text.length() > max) {
            throw new ApiException(tooLong);
        }
        return text;
    }

    /** Publications with their authors, the reader's likes and follows, and the last comments (5 queries). */
    private List<PostView> views(List<Post> posts, Optional<User> reader) {
        if (posts.isEmpty()) {
            return List.of();
        }
        Long readerId = SocialPeople.idOf(reader);
        List<Long> ids = posts.stream().map(Post::getId).toList();
        Map<Long, List<PostComment>> comments = commentRepository.findByPostIdInOrderByIdAsc(ids).stream()
                .collect(Collectors.groupingBy(PostComment::getPostId));
        Set<Long> liked = readerId == null ? Set.of() : likeRepository.findByUserIdAndPostIdIn(readerId, ids).stream()
                .map(PostLike::getPostId).collect(Collectors.toSet());
        Set<Long> followed = readerId == null ? Set.of() : new HashSet<>(followRepository.followedBy(readerId));

        Set<Long> authorIds = new HashSet<>();
        posts.forEach(p -> authorIds.add(p.getAuthorId()));
        comments.values().forEach(list -> list.forEach(c -> authorIds.add(c.getAuthorId())));
        Map<Long, Author> authors = people.authors(authorIds);

        List<PostView> views = new ArrayList<>();
        for (Post p : posts) {
            List<PostComment> all = comments.getOrDefault(p.getId(), List.of());
            List<PostComment> last = all.subList(Math.max(0, all.size() - COMMENTS_SHOWN), all.size());
            views.add(new PostView(p.getId(), authors.get(p.getAuthorId()), p.getContent(), p.getCreatedAt(),
                    liked.contains(p.getId()), followed.contains(p.getAuthorId()),
                    p.getAuthorId().equals(readerId),
                    last.stream().map(c -> comment(c, authors, readerId)).toList(),
                    all.size() > last.size()));
        }
        return views;
    }

    private static CommentView comment(PostComment c, Map<Long, Author> authors, Long readerId) {
        return new CommentView(c.getId(), authors.get(c.getAuthorId()), c.getContent(), c.getCreatedAt(),
                c.getAuthorId().equals(readerId));
    }
}
