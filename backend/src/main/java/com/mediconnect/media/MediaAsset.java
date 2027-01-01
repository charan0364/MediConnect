package com.mediconnect.media;

import jakarta.persistence.*;
import java.time.Instant;

/** One uploaded file: who owns it and what it is. The file itself is in FileStorage. */
@Entity
@Table(name = "media_assets")
public class MediaAsset {
    @Id
    private String storageKey;
    private Long ownerId;
    private String contentType;
    private Long sizeBytes;
    private Instant createdAt;

    protected MediaAsset() {}

    public MediaAsset(String storageKey, Long ownerId, String contentType, long sizeBytes) {
        this.storageKey = storageKey;
        this.ownerId = ownerId;
        this.contentType = contentType;
        this.sizeBytes = sizeBytes;
        this.createdAt = Instant.now();
    }

    public Long getOwnerId() { return ownerId; }
}
