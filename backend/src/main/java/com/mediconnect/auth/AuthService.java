package com.mediconnect.auth;

import com.mediconnect.common.Errors;
import com.mediconnect.doctor.DoctorProfile;
import com.mediconnect.doctor.DoctorProfileRepository;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository users;
    private final DoctorProfileRepository profiles;
    private final PasswordEncoder passwords;
    private final JwtEncoder jwtEncoder;

    public AuthService(UserRepository users, DoctorProfileRepository profiles,
                       PasswordEncoder passwords, JwtEncoder jwtEncoder) {
        this.users = users;
        this.profiles = profiles;
        this.passwords = passwords;
        this.jwtEncoder = jwtEncoder;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalize(request.email());
        if (tooLongForBcrypt(request.password())) {
            throw Errors.badRequest("Password is too long");
        }
        if (users.existsByEmail(email)) {
            throw Errors.conflict("An account with this email already exists");
        }
        User user = users.save(new User(email, passwords.encode(request.password())));
        profiles.save(new DoctorProfile(user.getId(), request.fullName().trim(), request.specialty().trim()));
        return tokenFor(user);
    }

    public AuthResponse login(LoginRequest request) {
        // Same message for wrong email and wrong password, so nobody can probe for accounts
        User user = users.findByEmail(normalize(request.email()))
                .filter(u -> !tooLongForBcrypt(request.password()))
                .filter(u -> passwords.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> Errors.unauthorized("Wrong email or password"));
        ensureProfile(user);
        return tokenFor(user);
    }

    /** Every account has a profile. If one is missing, make a default one at login. */
    private void ensureProfile(User user) {
        if (!profiles.existsById(user.getId())) {
            String name = user.getEmail().split("@")[0];
            profiles.save(new DoctorProfile(user.getId(), name.substring(0, Math.min(name.length(), 100)),
                    "General Medicine"));
        }
    }

    private AuthResponse tokenFor(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(now.plus(Duration.ofHours(8)))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new AuthResponse(user.getId(), token);
    }

    private static boolean tooLongForBcrypt(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > 72;
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
