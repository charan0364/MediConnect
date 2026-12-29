package com.mediconnect.comment;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentRepository extends JpaRepository<Comment, Long> {
    Slice<Comment> findByPostIdOrderByCreatedAtAscIdAsc(Long postId, Pageable pageable);
}
