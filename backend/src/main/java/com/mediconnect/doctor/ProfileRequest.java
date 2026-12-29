package com.mediconnect.doctor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfileRequest(
        @NotBlank @Size(max = 100) String fullName,
        @NotBlank @Size(max = 100) String specialty,
        @Size(max = 100) String location,
        @Size(max = 150) String workplace,
        @Size(max = 1000) String education,
        @Size(max = 2000) String experience) {}
