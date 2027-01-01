package com.mediconnect.post;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "posts")
public class Post {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long authorId;
    private String content;
    private String imageKey;
    private Instant createdAt;
    private Instant updatedAt;

    protected Post() {}

    public Post(Long authorId, String content, String imageKey) {
        this.authorId = authorId;
        this.content = content;
        this.imageKey = imageKey;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public void edit(String newContent) {
        this.content = newContent;
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getAuthorId() { return authorId; }
}
