package com.mediconnect.post;

import java.time.Instant;

public record PostResponse(Long id, Long authorId, String authorName, String specialty, String content,
                           Instant createdAt, Instant updatedAt,
                           long likeCount, long commentCount, long myLikes,
                           String imageKey, String authorPhoto) {}
