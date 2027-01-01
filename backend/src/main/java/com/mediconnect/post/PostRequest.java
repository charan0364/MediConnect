package com.mediconnect.post;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PostRequest(@NotBlank @Size(max = 5000) String content, @Size(max = 50) String imageKey) {}
