package com.mediconnect.post;

import java.io.Serializable;

public record PostLikeId(Long postId, Long userId) implements Serializable {}
