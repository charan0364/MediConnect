package com.mediconnect.media;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Where picture files are kept. By default a folder on this computer (backend/uploads).
 * Set app.storage.type=r2 to use Cloudflare R2 instead.
 */
@Component
public class FileStorage {
    private final Path folder;
    private final S3Client r2;

    public FileStorage(@Value("${app.storage.type:local}") String type,
                       @Value("${app.storage.dir:uploads}") String dir,
                       @Value("${app.r2.endpoint:}") String endpoint,
                       @Value("${app.r2.bucket:}") String bucket,
                       @Value("${app.r2.access-key:}") String accessKey,
                       @Value("${app.r2.secret-key:}") String secretKey) {
        this.folder = Path.of(dir);
        if (type.equalsIgnoreCase("r2")) {
            if (endpoint.isBlank() || bucket.isBlank() || accessKey.isBlank() || secretKey.isBlank()) {
                throw new IllegalStateException(
                        "R2 needs app.r2.endpoint, app.r2.bucket, app.r2.access-key and app.r2.secret-key");
            }
            this.r2 = new S3Client(endpoint, bucket, accessKey, secretKey);
        } else {
            this.r2 = null;
        }
    }

    public void save(String key, byte[] data, String contentType) throws IOException {
        if (r2 != null) {
            r2.put(key, data, contentType);
            return;
        }
        Files.createDirectories(folder);
        Files.write(folder.resolve(key), data);
    }

    /** Returns null when there is no such file. */
    public byte[] load(String key) throws IOException {
        if (r2 != null) {
            return r2.get(key);
        }
        Path file = folder.resolve(key);
        return Files.exists(file) ? Files.readAllBytes(file) : null;
    }
}
