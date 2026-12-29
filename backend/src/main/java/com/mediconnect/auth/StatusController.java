package com.mediconnect.auth;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class StatusController {

    @GetMapping("/api/auth/status")
    public String status() {
        return "MediConnect backend is running";
    }
}