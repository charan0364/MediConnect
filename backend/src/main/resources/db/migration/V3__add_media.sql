CREATE TABLE media_assets (
    storage_key  VARCHAR(50) PRIMARY KEY,
    owner_id     BIGINT      NOT NULL REFERENCES users (id),
    content_type VARCHAR(20) NOT NULL,
    size_bytes   BIGINT      NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL
);

ALTER TABLE doctor_profiles ADD COLUMN banner TEXT;
ALTER TABLE posts ADD COLUMN image_key VARCHAR(50);
