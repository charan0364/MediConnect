package com.mediconnect.post;

import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PostRepository extends JpaRepository<Post, Long> {

    // One query gets the post, its author and the counts
    String VIEW = """
            select new com.mediconnect.post.PostResponse(
                p.id, p.authorId, d.fullName, d.specialty, p.content, p.createdAt, p.updatedAt,
                (select count(l) from PostLike l where l.postId = p.id),
                (select count(c) from Comment c where c.postId = p.id),
                (select count(m) from PostLike m where m.postId = p.id and m.userId = :me),
                p.imageKey, d.photo)
            from Post p join DoctorProfile d on d.userId = p.authorId
            """;

    @Query(VIEW + " order by p.createdAt desc, p.id desc")
    Slice<PostResponse> feed(@Param("me") Long me, Pageable pageable);

    @Query(VIEW + " where p.id = :id")
    Optional<PostResponse> view(@Param("id") Long id, @Param("me") Long me);
}
