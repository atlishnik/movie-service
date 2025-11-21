package com.server.movie_service.util;

import com.server.movie_service.entity.User;
import com.server.movie_service.service.UserService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class JwtFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final UserService userService; // Добавляем UserService

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        String token = extractToken(request);

        if (token != null && jwtUtil.validateToken(token)) {
            String username = jwtUtil.getUsernameFromToken(token);
            String role = jwtUtil.getRoleFromToken(token);

            // Для отладки - выводим информацию о пользователе и роли
            System.out.println("=== JWT FILTER DEBUG ===");
            System.out.println("Request URI: " + request.getRequestURI());
            System.out.println("Username: " + username);
            System.out.println("Role: " + role);
            System.out.println("Token valid: " + jwtUtil.validateToken(token));

            // Проверяем, не заблокирован ли пользователь
            Optional<User> userOpt = userService.getUserByEmail(username);
            if (userOpt.isPresent() && userOpt.get().isBlocked()) {
                System.out.println("User is BLOCKED: " + username);

                // Очищаем куки с JWT
                Cookie jwtCookie = new Cookie("jwt", "");
                jwtCookie.setHttpOnly(true);
                jwtCookie.setSecure(false);
                jwtCookie.setPath("/");
                jwtCookie.setMaxAge(0);
                response.addCookie(jwtCookie);

                // Устанавливаем ответ 403
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType("application/json");
                response.getWriter().write("{\"error\": \"USER_BLOCKED\", \"message\": \"Ваш аккаунт заблокирован\"}");
                return; // Прерываем цепочку фильтров
            }

            // Если пользователь не заблокирован, устанавливаем аутентификацию
            UsernamePasswordAuthenticationToken auth =
                    new UsernamePasswordAuthenticationToken(
                            username,
                            null,
                            Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + role))
                    );

            SecurityContextHolder.getContext().setAuthentication(auth);
            System.out.println("Authentication set in SecurityContext");
            System.out.println("=== END DEBUG ===");
        } else {
            System.out.println("=== JWT FILTER DEBUG ===");
            System.out.println("Request URI: " + request.getRequestURI());
            System.out.println("Token extracted: " + (token != null));
            System.out.println("Token valid: " + (token != null && jwtUtil.validateToken(token)));
            System.out.println("=== END DEBUG ===");
        }

        filterChain.doFilter(request, response);
    }

    private String extractToken(HttpServletRequest request) {
        // Подробная отладка cookies
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            System.out.println("=== COOKIES DEBUG ===");
            for (Cookie cookie : cookies) {
                System.out.println("Cookie: " + cookie.getName() + " = " +
                        (cookie.getName().equals("jwt") ? cookie.getValue().substring(0, Math.min(20, cookie.getValue().length())) + "..." : cookie.getValue()));
            }
            System.out.println("=== END COOKIES DEBUG ===");

            for (Cookie cookie : cookies) {
                if ("jwt".equals(cookie.getName())) {
                    String token = cookie.getValue();
                    System.out.println("Found JWT in cookie, length: " + token.length());
                    return token;
                }
            }
        } else {
            System.out.println("No cookies in request");
        }

        // Проверяем заголовок Authorization
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            System.out.println("Found JWT in Authorization header, length: " + token.length());
            return token;
        }

        System.out.println("No JWT token found in request");
        return null;
    }

    // Добавляем метод для исключения некоторых URL из фильтрации
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) throws ServletException {
        String path = request.getRequestURI();
        // Исключаем публичные endpoints из JWT фильтрации
        return path.startsWith("/api/auth/") ||
                path.startsWith("/api/movies/") &&
                        !path.contains("/reviews") &&
                        request.getMethod().equals("GET");
    }
}