package com.mediconnect.doctor;

import jakarta.validation.constraints.Size;

/** The key of an uploaded picture. An empty value removes the picture. */
public record PhotoRequest(@Size(max = 50) String key) {}
