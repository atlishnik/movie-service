package com.server.movie_service.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "user")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Long id;

    @Column(name = "username", nullable = false, unique = true, length = 50)
    private String login;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    private String avatarUrl;

    @Column(columnDefinition = "TEXT")
    private String about;

    @Column(name="blocked", nullable = false)
    private boolean blocked=false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.USER;

    @CreationTimestamp
    @Column(name = "registration_date")
    private LocalDateTime registrationDate;

    // ИСПРАВЛЕННЫЙ ГЕТТЕР - возвращаем исходное значение
    public String getAvatarUrl() {
        return avatarUrl;
    }
}