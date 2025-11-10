package com.server.movie_service.controller;

import com.server.movie_service.dto.UserDTO;
import com.server.movie_service.entity.User;
import com.server.movie_service.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    // Получить всех пользователей
    @GetMapping
    public ResponseEntity<List<UserDTO>> getAllUsers() {
        List<UserDTO> users = userService.getAllUsers().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(users);
    }

    // Получить пользователя по id
    @GetMapping("/{id}")
    public ResponseEntity<UserDTO> getUserById(@PathVariable Long id) {
        return userService.getUserById(id)
                .map(user -> ResponseEntity.ok(toDTO(user)))
                .orElse(ResponseEntity.notFound().build());
    }

    // Получить пользователя по email
    @GetMapping("/email/{email}")
    public ResponseEntity<UserDTO> getUserByEmail(@PathVariable String email) {
        return userService.getUserByEmail(email)
                .map(user -> ResponseEntity.ok(toDTO(user)))
                .orElse(ResponseEntity.notFound().build());
    }

    // Создать нового пользователя
    @PostMapping
    public ResponseEntity<UserDTO> createUser(@RequestBody UserDTO userDTO) {
        User user = fromDTO(userDTO);
        User saved = userService.saveUser(user);
        return ResponseEntity.ok(toDTO(saved));
    }

    // Обновить пользователя
    @PutMapping("/{id}")
    public ResponseEntity<UserDTO> updateUser(@PathVariable Long id, @RequestBody UserDTO userDTO) {
        return userService.getUserById(id)
                .map(existing -> {
                    existing.setLogin(userDTO.getLogin());
                    existing.setEmail(userDTO.getEmail());
                    existing.setAvatarUrl(userDTO.getAvatarUrl());
                    existing.setAbout(userDTO.getAbout());
                    existing.setRole(userDTO.getRole());
                    User updated = userService.saveUser(existing);
                    return ResponseEntity.ok(toDTO(updated));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // Удалить пользователя
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    // --- Вспомогательные методы преобразования ---
    private UserDTO toDTO(User user) {
        return UserDTO.builder()
                .id(user.getId())
                .login(user.getLogin())
                .email(user.getEmail())
                .role(user.getRole())
                .avatarUrl(user.getAvatarUrl())
                .about(user.getAbout())
                .build();
    }

    private User fromDTO(UserDTO dto) {
        return User.builder()
                .id(dto.getId())
                .login(dto.getLogin())
                .email(dto.getEmail())
                .avatarUrl(dto.getAvatarUrl())
                .about(dto.getAbout())
                .role(dto.getRole())
                .build();
    }
}
