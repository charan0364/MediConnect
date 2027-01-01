package com.mediconnect.media;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * The two requests we need from Cloudflare R2 (save a file, read a file), signed the
 * way S3-compatible storage expects (AWS Signature Version 4). No extra library needed.
 */
class S3Client {
    private static final DateTimeFormatter STAMP =
            DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);

    private final HttpClient http = HttpClient.newHttpClient();
    private final String endpoint;
    private final String bucket;
    private final String accessKey;
    private final String secretKey;

    S3Client(String endpoint, String bucket, String accessKey, String secretKey) {
        this.endpoint = endpoint.replaceAll("/+$", "");
        this.bucket = bucket;
        this.accessKey = accessKey;
        this.secretKey = secretKey;
    }

    void put(String key, byte[] data, String contentType) throws IOException {
        HttpResponse<byte[]> response = send("PUT", key, data, contentType);
        if (response.statusCode() != 200) {
            throw new IOException("R2 refused the upload (status " + response.statusCode() + "): "
                    + new String(response.body(), StandardCharsets.UTF_8));
        }
    }

    /** Returns null when there is no such file. */
    byte[] get(String key) throws IOException {
        HttpResponse<byte[]> response = send("GET", key, new byte[0], null);
        if (response.statusCode() == 404) {
            return null;
        }
        if (response.statusCode() != 200) {
            throw new IOException("R2 refused the download (status " + response.statusCode() + ")");
        }
        return response.body();
    }

    private HttpResponse<byte[]> send(String method, String key, byte[] body, String contentType)
            throws IOException {
        URI uri = URI.create(endpoint + "/" + bucket + "/" + key);
        String time = STAMP.format(Instant.now());
        String bodyHash = sha256(body);

        Map<String, String> signed = new TreeMap<>();
        signed.put("host", uri.getAuthority());
        signed.put("x-amz-content-sha256", bodyHash);
        signed.put("x-amz-date", time);

        HttpRequest.Builder request = HttpRequest.newBuilder(uri)
                .header("x-amz-content-sha256", bodyHash)
                .header("x-amz-date", time)
                .header("Authorization", authorization(method, uri.getRawPath(), signed, bodyHash,
                        time, "auto", accessKey, secretKey));
        if (contentType != null) {
            request.header("Content-Type", contentType);
        }
        request.method(method, method.equals("PUT")
                ? HttpRequest.BodyPublishers.ofByteArray(body)
                : HttpRequest.BodyPublishers.noBody());
        try {
            return http.send(request.build(), HttpResponse.BodyHandlers.ofByteArray());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Storage request was interrupted", e);
        }
    }

    static String authorization(String method, String path, Map<String, String> headers, String bodyHash,
                                String time, String region, String accessKey, String secretKey) {
        StringBuilder canonicalHeaders = new StringBuilder();
        new TreeMap<>(headers).forEach((name, value) ->
                canonicalHeaders.append(name).append(':').append(value).append('\n'));
        String names = String.join(";", new TreeMap<>(headers).keySet());
        String canonical = method + "\n" + path + "\n\n" + canonicalHeaders + "\n" + names + "\n" + bodyHash;

        String day = time.substring(0, 8);
        String scope = day + "/" + region + "/s3/aws4_request";
        String toSign = "AWS4-HMAC-SHA256\n" + time + "\n" + scope + "\n"
                + sha256(canonical.getBytes(StandardCharsets.UTF_8));

        byte[] key = hmac(("AWS4" + secretKey).getBytes(StandardCharsets.UTF_8), day);
        key = hmac(hmac(hmac(key, region), "s3"), "aws4_request");
        return "AWS4-HMAC-SHA256 Credential=" + accessKey + "/" + scope
                + ",SignedHeaders=" + names
                + ",Signature=" + HexFormat.of().formatHex(hmac(key, toSign));
    }

    static String sha256(byte[] data) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static byte[] hmac(byte[] key, String text) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return mac.doFinal(text.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
