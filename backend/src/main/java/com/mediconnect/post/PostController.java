package com.mediconnect.post;

import com.mediconnect.common.CurrentUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/posts")
public class PostController {
    private final PostService posts;

    public PostController(PostService posts) {
        this.posts = posts;
    }

    @GetMapping
    public List<PostResponse> feed(@AuthenticationPrincipal Jwt jwt, @RequestParam(defaultValue = "0") int page) {
        return posts.feed(CurrentUser.id(jwt), page);
    }

    @GetMapping("/{id}")
    public PostResponse view(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return posts.view(id, CurrentUser.id(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PostResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PostRequest request) {
        return posts.create(CurrentUser.id(jwt), request.content(), request.imageKey());
    }

    @PutMapping("/{id}")
    public PostResponse edit(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                             @Valid @RequestBody PostRequest request) {
        return posts.edit(id, CurrentUser.id(jwt), request.content());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        posts.delete(id, CurrentUser.id(jwt));
    }

    @PutMapping("/{id}/like")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void like(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        posts.like(id, CurrentUser.id(jwt));
    }

    @DeleteMapping("/{id}/like")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unlike(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        posts.unlike(id, CurrentUser.id(jwt));
    }
}
