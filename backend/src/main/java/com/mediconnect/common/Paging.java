package com.mediconnect.common;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

public final class Paging {
    private Paging() {}

    public static Pageable of(int page) {
        return PageRequest.of(Math.max(page, 0), 20);
    }
}
