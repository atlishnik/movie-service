package com.server.movie_service.service.impl;

import com.server.movie_service.dto.AuthRequest;
import com.server.movie_service.dto.RegisterRequest;
import com.server.movie_service.dto.UserDTO;
import com.server.movie_service.entity.Role;
import com.server.movie_service.entity.User;
import com.server.movie_service.repository.UserRepository;
import com.server.movie_service.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public UserDTO register(RegisterRequest registerRequest) {
        if (userRepository.existsByEmail(registerRequest.getEmail())) {
            throw new RuntimeException("User with this email already exists");
        }

        User user = User.builder()
                .login(registerRequest.getLogin())
                .email(registerRequest.getEmail())
                .passwordHash(passwordEncoder.encode(registerRequest.getPassword()))
                .role(Role.USER)
                .build();

        userRepository.save(user);

        return UserDTO.builder()
                .id(user.getId())
                .login(user.getLogin())
                .email(user.getEmail())
                .role(user.getRole())
                .avatarUrl(user.getAvatarUrl())
                .about(user.getAbout())
                .build();
    }

    @Override
    public UserDTO login(AuthRequest authRequest) {
        String loginOrEmail = authRequest.getLoginOrEmail();
        User user;

        if (loginOrEmail.contains("@")) {
            user = userRepository.findByEmail(loginOrEmail)
                    .orElseThrow(() -> new RuntimeException("User not found"));
        } else {
            user = userRepository.findByLogin(loginOrEmail)
                    .orElseThrow(() -> new RuntimeException("User not found"));
        }

        if (!passwordEncoder.matches(authRequest.getPassword(), user.getPasswordHash())) {
            throw new RuntimeException("Invalid password");
        }

        return UserDTO.builder()
                .id(user.getId())
                .login(user.getLogin())
                .email(user.getEmail())
                .role(user.getRole())
                .avatarUrl(user.getAvatarUrl())
                .about(user.getAbout())
                .build();
    }

    @Override
    public String logout() {
        return "Logged out successfully";
    }
}
