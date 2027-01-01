package com.mediconnect.media;

import com.mediconnect.common.Errors;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class MediaService {
    static final int MAX_BYTES = 5 * 1024 * 1024;

    private final FileStorage storage;
    private final MediaRepository assets;

    public MediaService(FileStorage storage, MediaRepository assets) {
        this.storage = storage;
        this.assets = assets;
    }

    /** Saves a JPG or PNG and returns its key. */
    public String save(Long owner, byte[] data) {
        if (data.length > MAX_BYTES) {
            throw Errors.badRequest("Picture is too large (5 MB at most)");
        }
        // Look at the file's first bytes, so a renamed file cannot pretend to be a picture
        boolean jpeg = data.length > 3 && (data[0] & 0xFF) == 0xFF && (data[1] & 0xFF) == 0xD8
                && (data[2] & 0xFF) == 0xFF;
        boolean png = data.length > 8 && (data[0] & 0xFF) == 0x89 && data[1] == 'P' && data[2] == 'N'
                && data[3] == 'G';
        if (!jpeg && !png) {
            throw Errors.badRequest("Use a JPG or PNG picture");
        }
        String key = UUID.randomUUID() + (jpeg ? ".jpg" : ".png");
        String type = jpeg ? "image/jpeg" : "image/png";
        try {
            storage.save(key, data, type);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        assets.save(new MediaAsset(key, owner, type, data.length));
        return key;
    }

    public byte[] load(String key) {
        // Only names we created are allowed, which blocks paths like ../../secrets
        if (!key.matches("[0-9a-f-]{36}\\.(jpg|png)")) {
            throw Errors.notFound("File not found");
        }
        try {
            byte[] data = storage.load(key);
            if (data == null) {
                throw Errors.notFound("File not found");
            }
            return data;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** Stops one doctor from attaching a file that another doctor uploaded. */
    public void requireOwner(String key, Long me) {
        if (!assets.findById(key).map(a -> a.getOwnerId().equals(me)).orElse(false)) {
            throw Errors.badRequest("Upload the picture first");
        }
    }
}
