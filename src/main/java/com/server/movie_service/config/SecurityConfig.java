package com.server.movie_service.config;

import com.server.movie_service.util.JwtFilter;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(authz -> authz
                        // Разрешаем ВСЕ статические ресурсы без аутентификации
                        // В SecurityConfig.java добавим новые маршруты в разрешенные:
                        .requestMatchers(
                                "/",
                                "/static/**",
                                "/index",
                                "/login",
                                "/register",
                                "/movie",
                                "/profile",
                                "/movies/**",
                                "/search",
                                "/admin",
                                "/static/**",
                                "/css/**",
                                "/js/**",
                                "/html/**",
                                "/image/**",
                                "/catalog",
                                "/actors",
                                "/actor",
                                "/favicon.ico"  // ДОБАВЛЕНО: разрешаем favicon
                        ).permitAll()

                        // API endpoints - разрешаем публичные запросы
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers("/api/movies/**").permitAll()
                        .requestMatchers("/api/genres/**").permitAll()
                        .requestMatchers("/api/actors/**").permitAll()
                        .requestMatchers("/api/actors/{id}/movies").permitAll()
                        // В SecurityConfig.java в разделе разрешенных endpoints добавьте:
                        .requestMatchers("/api/actors/search/**").permitAll()
                        // В SecurityConfig.java убедитесь, что есть эти разрешения:
                        .requestMatchers("/api/actors/search/**").permitAll()
                        .requestMatchers("/api/movies/search/**").permitAll()
                        .requestMatchers("/api/directors/**").permitAll()
                        .requestMatchers("/register").permitAll()
                        .requestMatchers("/api/users/me/**").permitAll()

                        // Разрешаем получение отзывов без авторизации
                        .requestMatchers(HttpMethod.GET, "/api/reviews/movie/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/reviews/user/**").permitAll()

                        // Админские endpoints - требуют роли ADMIN
                        .requestMatchers("/api/admin/**").hasAuthority("ROLE_ADMIN")

                        // Защищенные endpoints (только для создания/изменения/удаления отзывов)
                        .requestMatchers(HttpMethod.POST, "/api/reviews/**").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/api/reviews/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/users/upload-avatar").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/api/reviews/**").authenticated()
                        .requestMatchers("/api/reviews/movie/*/my").authenticated()

                        .requestMatchers("/api/users/**").authenticated()

                        // Все остальные запросы требуют аутентификации
                        .anyRequest().authenticated()
                )
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\": \"UNAUTHORIZED\", \"message\": \"Требуется аутентификация\"}");
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\": \"ACCESS_DENIED\", \"message\": \"Доступ запрещен\"}");
                        })
                )
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .logoutSuccessHandler((request, response, authentication) -> {
                            Cookie jwtCookie = new Cookie("jwt", "");
                            jwtCookie.setHttpOnly(true);
                            jwtCookie.setSecure(false);
                            jwtCookie.setPath("/");
                            jwtCookie.setMaxAge(0);
                            response.addCookie(jwtCookie);
                            response.setStatus(200);
                            response.getWriter().write("{\"message\": \"Logged out successfully\"}");
                        })
                        .permitAll()
                )
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}