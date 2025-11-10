package com.server.movie_service.service.impl;

import com.server.movie_service.config.JwtUtil;
import com.server.movie_service.dto.AuthRequest;
import com.server.movie_service.dto.AuthResponse;
import com.server.movie_service.dto.RegisterRequest;
import com.server.movie_service.dto.UserDTO;
import com.server.movie_service.entity.Role;
import com.server.movie_service.entity.User;
import com.server.movie_service.repository.UserRepository;
import com.server.movie_service.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Override
    public UserDTO register(RegisterRequest registerRequest) {
        // Проверяем существование пользователя
        if (userRepository.findByEmail(registerRequest.getEmail()).isPresent()) {
            throw new RuntimeException("Пользователь с таким email уже существует");
        }
        if (userRepository.findByLogin(registerRequest.getLogin()).isPresent()) {
            throw new RuntimeException("Пользователь с таким логином уже существует");
        }

        User user = User.builder()
                .login(registerRequest.getLogin())
                .email(registerRequest.getEmail())
                .passwordHash(passwordEncoder.encode(registerRequest.getPassword()))
                .role(Role.USER)
                .registrationDate(LocalDateTime.now())
                .build();

        User savedUser = userRepository.save(user);

        return UserDTO.builder()
                .id(savedUser.getId())
                .login(savedUser.getLogin())
                .email(savedUser.getEmail())
                .role(savedUser.getRole())
                .avatarUrl(savedUser.getAvatarUrl())
                .about(savedUser.getAbout())
                .registrationDate(savedUser.getRegistrationDate())
                .build();
    }

    @Override
    public AuthResponse login(AuthRequest authRequest) {
        String loginOrEmail = authRequest.getLoginOrEmail();
        User user;

        // Пробуем найти по email
        if (loginOrEmail.contains("@")) {
            user = userRepository.findByEmail(loginOrEmail)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден"));
        } else {
            // Ищем по логину
            user = userRepository.findByLogin(loginOrEmail)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден"));
        }

        // Проверяем пароль
        if (!passwordEncoder.matches(authRequest.getPassword(), user.getPasswordHash())) {
            throw new RuntimeException("Неверный пароль");
        }

        String token = jwtUtil.generateToken(user.getLogin(), user.getRole().name());
        return new AuthResponse(token);
    }

    @Override
    public String logout() {
        return "Успешный выход из системы";
    }
}