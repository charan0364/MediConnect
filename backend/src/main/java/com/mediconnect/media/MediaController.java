package com.mediconnect.media;

import com.mediconnect.common.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class MediaController {
    private final MediaService media;

    public MediaController(MediaService media) {
        this.media = media;
    }

    /** The request body is the picture itself. */
    @PostMapping("/media")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> upload(@AuthenticationPrincipal Jwt jwt, HttpServletRequest request)
            throws IOException {
        byte[] data = request.getInputStream().readNBytes(MediaService.MAX_BYTES + 1);
        return Map.of("key", media.save(CurrentUser.id(jwt), data));
    }

    // Public, because an <img> tag cannot send the login token. The names are random.
    @GetMapping("/files/{key:.+}")
    public ResponseEntity<byte[]> file(@PathVariable String key) {
        byte[] data = media.load(key);
        return ResponseEntity.ok()
                .contentType(key.endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
                .header("X-Content-Type-Options", "nosniff")
                .body(data);
    }
}
