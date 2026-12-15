package com.example.userservice.social.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * A publication as the reader sees it. No figure on purpose (no count of likes, comments
 * or followers): the feed shows people and their work, not numbers.
 *
 * @param liked        the reader likes it
 * @param following    the reader follows its author
 * @param mine         the reader wrote it
 * @param comments     the last comments (3 at most), oldest first
 * @param moreComments there are older comments to load
 */
public record PostView(Long id, Author author, String content, LocalDateTime createdAt,
                       boolean liked, boolean following, boolean mine,
                       List<CommentView> comments, boolean moreComments) {
}
