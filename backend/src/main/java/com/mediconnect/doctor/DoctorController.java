package com.mediconnect.doctor;

import com.mediconnect.common.CurrentUser;
import com.mediconnect.common.Errors;
import com.mediconnect.common.Paging;
import com.mediconnect.media.MediaService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

// Small enough to skip a separate service for now; add one when rules grow
@RestController
@RequestMapping("/api/doctors")
public class DoctorController {
    private final DoctorProfileRepository profiles;

    private final MediaService media;

    public DoctorController(DoctorProfileRepository profiles, MediaService media) {
        this.profiles = profiles;
        this.media = media;
    }

    @GetMapping
    public List<DoctorProfile> search(@RequestParam(defaultValue = "") String name,
                                      @RequestParam(defaultValue = "") String specialty,
                                      @RequestParam(defaultValue = "") String location,
                                      @RequestParam(defaultValue = "0") int page) {
        return profiles.search(name, specialty, location, Paging.of(page)).getContent();
    }

    @GetMapping("/me")
    public DoctorProfile me(@AuthenticationPrincipal Jwt jwt) {
        return find(CurrentUser.id(jwt));
    }

    @PutMapping("/me")
    public DoctorProfile update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProfileRequest request) {
        DoctorProfile profile = find(CurrentUser.id(jwt));
        profile.update(request);
        return profiles.save(profile);
    }

    @PutMapping("/me/photo")
    public DoctorProfile updatePhoto(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PhotoRequest request) {
        DoctorProfile profile = find(CurrentUser.id(jwt));
        profile.changePhoto(fileUrl(request.key(), profile.getUserId()));
        return profiles.save(profile);
    }

    @PutMapping("/me/banner")
    public DoctorProfile updateBanner(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PhotoRequest request) {
        DoctorProfile profile = find(CurrentUser.id(jwt));
        profile.changeBanner(fileUrl(request.key(), profile.getUserId()));
        return profiles.save(profile);
    }

    private String fileUrl(String key, Long me) {
        if (key == null || key.isEmpty()) {
            return null;
        }
        media.requireOwner(key, me);
        return "/api/files/" + key;
    }

    @GetMapping("/{id}")
    public DoctorProfile get(@PathVariable Long id) {
        return find(id);
    }

    private DoctorProfile find(Long id) {
        return profiles.findById(id).orElseThrow(() -> Errors.notFound("Doctor not found"));
    }
}
