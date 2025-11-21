package com.server.movie_service.util;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;

@Slf4j
@Component
public class JwtUtil {

    @Value("${jwt.secret:myDefaultSecretKeyForMovieServiceApplication2024}")
    private String secret;

    @Value("${jwt.expiration:86400000}")
    private long expiration;

    private Key getSigningKey() {
        // Убедимся, что ключ достаточной длины
        byte[] keyBytes = secret.getBytes();
        if (keyBytes.length < 32) {
            // Дополняем до 32 байт если нужно
            byte[] newKeyBytes = new byte[32];
            System.arraycopy(keyBytes, 0, newKeyBytes, 0, Math.min(keyBytes.length, 32));
            keyBytes = newKeyBytes;
        }
        return Keys.hmacShaKeyFor(keyBytes);
    }

    public String generateToken(String username, String role) {
        try {
            return Jwts.builder()
                    .subject(username)
                    .claim("role", role)
                    .issuedAt(new Date())
                    .expiration(new Date(System.currentTimeMillis() + expiration))
                    .signWith(getSigningKey())
                    .compact();
        } catch (Exception e) {
            log.error("Ошибка генерации токена: {}", e.getMessage());
            throw new RuntimeException("Ошибка генерации токена", e);
        }
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parser()
                    .setSigningKey(getSigningKey())
                    .build()
                    .parseClaimsJws(token);
            return true;
        } catch (ExpiredJwtException e) {
            log.warn("JWT токен истек: {}", e.getMessage());
            return false;
        } catch (JwtException | IllegalArgumentException e) {
            log.warn("Невалидный JWT токен: {}", e.getMessage());
            return false;
        }
    }

    public String getUsernameFromToken(String token) {
        try {
            return Jwts.parser()
                    .setSigningKey(getSigningKey())
                    .build()
                    .parseClaimsJws(token)
                    .getBody()
                    .getSubject();
        } catch (Exception e) {
            log.error("Ошибка извлечения username из токена: {}", e.getMessage());
            throw new RuntimeException("Невалидный токен", e);
        }
    }

    public String getRoleFromToken(String token) {
        try {
            return Jwts.parser()
                    .setSigningKey(getSigningKey())
                    .build()
                    .parseClaimsJws(token)
                    .getBody()
                    .get("role", String.class);
        } catch (Exception e) {
            log.error("Ошибка извлечения роли из токена: {}", e.getMessage());
            throw new RuntimeException("Невалидный токен", e);
        }
    }

    // Добавляем метод для получения всех claims (полезной нагрузки)
    public Claims getAllClaimsFromToken(String token) {
        try {
            return Jwts.parser()
                    .setSigningKey(getSigningKey())
                    .build()
                    .parseClaimsJws(token)
                    .getBody();
        } catch (Exception e) {
            log.error("Ошибка извлечения claims из токена: {}", e.getMessage());
            throw new RuntimeException("Невалидный токен", e);
        }
    }

    // Добавляем метод для проверки истечения срока действия токена
    public boolean isTokenExpired(String token) {
        try {
            Date expiration = getAllClaimsFromToken(token).getExpiration();
            return expiration.before(new Date());
        } catch (Exception e) {
            log.error("Ошибка проверки срока действия токена: {}", e.getMessage());
            return true;
        }
    }

    // Добавляем метод для получения времени истечения токена
    public Date getExpirationDateFromToken(String token) {
        try {
            return getAllClaimsFromToken(token).getExpiration();
        } catch (Exception e) {
            log.error("Ошибка получения времени истечения токена: {}", e.getMessage());
            return null;
        }
    }
}