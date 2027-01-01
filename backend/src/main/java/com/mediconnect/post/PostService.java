package com.mediconnect.post;

import com.mediconnect.common.Errors;
import com.mediconnect.common.Paging;
import com.mediconnect.media.MediaService;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PostService {
    private final PostRepository posts;
    private final PostLikeRepository likes;

    private final MediaService media;

    public PostService(PostRepository posts, PostLikeRepository likes, MediaService media) {
        this.media = media;
        this.posts = posts;
        this.likes = likes;
    }

    public List<PostResponse> feed(Long me, int page) {
        return posts.feed(me, Paging.of(page)).getContent();
    }

    public PostResponse view(Long id, Long me) {
        return posts.view(id, me).orElseThrow(() -> Errors.notFound("Post not found"));
    }

    public PostResponse create(Long me, String content, String imageKey) {
        String image = (imageKey == null || imageKey.isEmpty()) ? null : imageKey;
        if (image != null) {
            media.requireOwner(image, me);
        }
        Post post = posts.save(new Post(me, content, image));
        return view(post.getId(), me);
    }

    @Transactional
    public PostResponse edit(Long id, Long me, String content) {
        ownPost(id, me).edit(content);
        return view(id, me);
    }

    @Transactional
    public void delete(Long id, Long me) {
        posts.delete(ownPost(id, me));
    }

    public void like(Long id, Long me) {
        requireExists(id);
        likes.like(id, me);
    }

    public void unlike(Long id, Long me) {
        requireExists(id);
        likes.deleteById(new PostLikeId(id, me));
    }

    private void requireExists(Long id) {
        if (!posts.existsById(id)) {
            throw Errors.notFound("Post not found");
        }
    }

    private Post ownPost(Long id, Long me) {
        Post post = posts.findById(id).orElseThrow(() -> Errors.notFound("Post not found"));
        if (!post.getAuthorId().equals(me)) {
            throw Errors.forbidden("You can only change your own posts");
        }
        return post;
    }
}
