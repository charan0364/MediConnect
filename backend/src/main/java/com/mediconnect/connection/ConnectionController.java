package com.mediconnect.connection;

import com.mediconnect.common.CurrentUser;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/connections")
public class ConnectionController {
    private final ConnectionService connections;

    public ConnectionController(ConnectionService connections) {
        this.connections = connections;
    }

    @GetMapping
    public List<Connection> accepted(@AuthenticationPrincipal Jwt jwt) {
        return connections.accepted(CurrentUser.id(jwt));
    }

    @GetMapping("/pending")
    public List<Connection> pending(@AuthenticationPrincipal Jwt jwt) {
        return connections.incoming(CurrentUser.id(jwt));
    }

    @GetMapping("/sent")
    public List<Connection> sent(@AuthenticationPrincipal Jwt jwt) {
        return connections.sent(CurrentUser.id(jwt));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal Jwt jwt, @PathVariable("id") Long id) {
        connections.remove(CurrentUser.id(jwt), id);
    }

    @PostMapping("/{doctorId}")
    @ResponseStatus(HttpStatus.CREATED)
    public Connection request(@AuthenticationPrincipal Jwt jwt, @PathVariable Long doctorId) {
        return connections.request(CurrentUser.id(jwt), doctorId);
    }

    @PutMapping("/{id}/accept")
    public Connection accept(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return connections.answer(CurrentUser.id(jwt), id, true);
    }

    @PutMapping("/{id}/reject")
    public Connection reject(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return connections.answer(CurrentUser.id(jwt), id, false);
    }
}
