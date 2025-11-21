package com.server.movie_service.controller;

import com.server.movie_service.dto.IconDTO;
import com.server.movie_service.dto.UserDTO;
import com.server.movie_service.entity.User;
import com.server.movie_service.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    // ИЗМЕНЕННЫЙ ПУТЬ - сохраняем в папку avatars
    private static final String UPLOAD_DIR = "static/image/avatars/";

    @PostMapping("/upload-avatar")
    public ResponseEntity<?> uploadAvatar(
            @RequestParam("file") MultipartFile file,
            @RequestParam("userId") Long userId) {
        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Файл не выбран"));
            }

            String contentType = file.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                return ResponseEntity.badRequest().body(Map.of("error", "Файл должен быть изображением"));
            }

            if (file.getSize() > 5 * 1024 * 1024) {
                return ResponseEntity.badRequest().body(Map.of("error", "Размер файла не должен превышать 5MB"));
            }

            User user = userService.getUserById(userId)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден"));

            // Создаем директорию, если она не существует
            Path uploadPath = Paths.get(UPLOAD_DIR);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            // Генерируем уникальное имя файла
            String originalFileName = file.getOriginalFilename();
            String fileExtension = "";
            if (originalFileName != null && originalFileName.contains(".")) {
                fileExtension = originalFileName.substring(originalFileName.lastIndexOf("."));
            }
            String fileName = "avatar_" + userId + "_" + UUID.randomUUID() + fileExtension;

            // Сохраняем файл
            Path filePath = uploadPath.resolve(fileName);
            Files.copy(file.getInputStream(), filePath);

            // Обновляем аватар пользователя - сохраняем только имя файла
            user.setAvatarUrl(fileName);
            User updatedUser = userService.saveUser(user);

            return ResponseEntity.ok(Map.of(
                    "fileName", fileName,
                    "message", "Аватар успешно загружен"
            ));

        } catch (IOException e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Ошибка при сохранении файла"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Ошибка при загрузке аватара: " + e.getMessage()));
        }
    }

    // Остальные методы остаются без изменений...
    @GetMapping("/me/{email}")
    public ResponseEntity<UserDTO> getUserByEmail(@PathVariable String email) {
        return userService.getUserByEmail(email)
                .map(user -> {
                    UserDTO dto = toDTO(user);
                    // ДОБАВЛЕНО: нормализуем URL аватара для ответа
                    if (dto.getAvatarUrl() != null && !dto.getAvatarUrl().startsWith("/")) {
                        dto.setAvatarUrl("/image/avatars/" + dto.getAvatarUrl());
                    }
                    return dto;
                })
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/me/{email}/icon")
    public ResponseEntity<IconDTO> getUserIcon(@PathVariable String email) {
        return ResponseEntity.ok(userService.getUserIcon(email));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserDTO> updateUser(@PathVariable Long id, @RequestBody UserDTO userDTO) {
        return userService.getUserById(id)
                .map(existing -> {
                    existing.setLogin(userDTO.getLogin());
                    existing.setEmail(userDTO.getEmail());
                    // НЕ перезаписываем avatarUrl если он не пришел в DTO
                    if (userDTO.getAvatarUrl() != null) {
                        existing.setAvatarUrl(userDTO.getAvatarUrl());
                    }
                    existing.setAbout(userDTO.getAbout());
                    existing.setRole(userDTO.getRole());
                    User updated = userService.saveUser(existing);
                    UserDTO responseDto = toDTO(updated);
                    // ДОБАВЛЕНО: нормализуем URL для ответа
                    if (responseDto.getAvatarUrl() != null && !responseDto.getAvatarUrl().startsWith("/")) {
                        responseDto.setAvatarUrl("/image/avatars/" + responseDto.getAvatarUrl());
                    }
                    return ResponseEntity.ok(responseDto);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    private UserDTO toDTO(User user) {
        return UserDTO.builder()
                .id(user.getId())
                .login(user.getLogin())
                .email(user.getEmail())
                .role(user.getRole())
                .avatarUrl(user.getAvatarUrl())
                .about(user.getAbout())
                .registrationDate(user.getRegistrationDate())
                .blocked(user.isBlocked())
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
                .blocked(dto.isBlocked())
                .build();
    }
}