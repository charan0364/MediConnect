package com.mediconnect.post;

import jakarta.persistence.*;

@Entity
@Table(name = "likes")
@IdClass(PostLikeId.class)
public class PostLike {
    @Id
    private Long postId;
    @Id
    private Long userId;

    protected PostLike() {}
}
