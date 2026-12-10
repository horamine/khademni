package com.freelance.projectservice.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;

import java.nio.charset.StandardCharsets;
import java.util.Date;

/** JWTs like the ones user-service issues, signed with the secret of application.properties. */
public final class TestTokens {

    public static final String SECRET = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";

    private TestTokens() {
    }

    public static String token(long userId, String role) {
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .setSubject("user" + userId + "@khademni.tn")
                .claim("role", role)
                .claim("userId", userId)
                .setIssuedAt(new Date(now))
                .setExpiration(new Date(now + 3_600_000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)), SignatureAlgorithm.HS256)
                .compact();
    }

    public static String bearer(long userId, String role) {
        return "Bearer " + token(userId, role);
    }
}
