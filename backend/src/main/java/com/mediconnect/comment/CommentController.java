package com.mediconnect.comment;

import com.mediconnect.common.CurrentUser;
import com.mediconnect.common.Errors;
import com.mediconnect.common.Paging;
import com.mediconnect.post.PostRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class CommentController {
    private final CommentRepository comments;
    private final PostRepository posts;

    public CommentController(CommentRepository comments, PostRepository posts) {
        this.comments = comments;
        this.posts = posts;
    }

    @GetMapping("/posts/{postId}/comments")
    public List<Comment> list(@PathVariable Long postId, @RequestParam(defaultValue = "0") int page) {
        requirePost(postId);
        return comments.findByPostIdOrderByCreatedAtAscIdAsc(postId, Paging.of(page)).getContent();
    }

    @PostMapping("/posts/{postId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public Comment add(@AuthenticationPrincipal Jwt jwt, @PathVariable Long postId,
                       @Valid @RequestBody CommentRequest request) {
        requirePost(postId);
        return comments.save(new Comment(postId, CurrentUser.id(jwt), request.content()));
    }

    @DeleteMapping("/comments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        Comment comment = comments.findById(id).orElseThrow(() -> Errors.notFound("Comment not found"));
        if (!comment.getAuthorId().equals(CurrentUser.id(jwt))) {
            throw Errors.forbidden("You can only delete your own comments");
        }
        comments.delete(comment);
    }

    private void requirePost(Long postId) {
        if (!posts.existsById(postId)) {
            throw Errors.notFound("Post not found");
        }
    }
}
