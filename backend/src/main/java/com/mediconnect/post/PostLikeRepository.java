package com.mediconnect.post;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface PostLikeRepository extends JpaRepository<PostLike, PostLikeId> {

    // Liking twice does nothing instead of failing
    @Transactional
    @Modifying
    @Query(value = "insert into likes (post_id, user_id) values (:postId, :userId) on conflict do nothing",
            nativeQuery = true)
    void like(@Param("postId") Long postId, @Param("userId") Long userId);
}
