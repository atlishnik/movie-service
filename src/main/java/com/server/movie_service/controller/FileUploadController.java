package com.server.movie_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/upload")
public class FileUploadController {

    // Базовый путь к статическим ресурсам
    private final String STATIC_RESOURCES_DIR = "D:/БГУИР/3 курс/1 семестр/Курсовой проект/movie-service/src/main/resources/static/";

    // Полные пути для загрузки
    private final String AVATAR_UPLOAD_DIR = STATIC_RESOURCES_DIR + "image/avatars/";
    private final String POSTER_UPLOAD_DIR = STATIC_RESOURCES_DIR + "image/films/";
    private final String ACTOR_UPLOAD_DIR = STATIC_RESOURCES_DIR + "image/actors/";

    @PostMapping("/avatar")
    public ResponseEntity<Map<String, String>> uploadAvatar(@RequestParam("file") MultipartFile file) {
        return handleFileUpload(file, AVATAR_UPLOAD_DIR, "avatars");
    }

    @PostMapping("/poster")
    public ResponseEntity<Map<String, String>> uploadPoster(@RequestParam("file") MultipartFile file) {
        return handleFileUpload(file, POSTER_UPLOAD_DIR, "films");
    }

    @PostMapping("/actor")
    public ResponseEntity<Map<String, String>> uploadActorPhoto(@RequestParam("file") MultipartFile file) {
        return handleFileUpload(file, ACTOR_UPLOAD_DIR, "actors");
    }

    private ResponseEntity<Map<String, String>> handleFileUpload(MultipartFile file, String uploadDir, String fileType) {
        try {
            // Проверяем тип файла
            if (file.isEmpty() || !file.getContentType().startsWith("image/")) {
                return ResponseEntity.badRequest().body(Map.of("error", "Файл должен быть изображением"));
            }

            // Проверяем размер файла (5MB)
            if (file.getSize() > 5 * 1024 * 1024) {
                return ResponseEntity.badRequest().body(Map.of("error", "Размер файла не должен превышать 5MB"));
            }

            // Создаем директорию если не существует
            Path uploadPath = Paths.get(uploadDir);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            // Генерируем уникальное имя файла
            String originalFileName = file.getOriginalFilename();
            String fileExtension = "";
            if (originalFileName != null && originalFileName.contains(".")) {
                fileExtension = originalFileName.substring(originalFileName.lastIndexOf("."));
            }
            String fileName = UUID.randomUUID().toString() + fileExtension;

            // Сохраняем файл
            Path filePath = uploadPath.resolve(fileName);
            Files.copy(file.getInputStream(), filePath);

            // Формируем ответ - возвращаем ТОЛЬКО имя файла для базы данных
            Map<String, String> response = new HashMap<>();

            // Для базы данных сохраняем только имя файла
            response.put("fileName", fileName);
            response.put("fileUrl", fileName); // Для обратной совместимости
            response.put("message", "Файл успешно загружен");

            return ResponseEntity.ok(response);

        } catch (IOException e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(Map.of("error", "Ошибка загрузки файла: " + e.getMessage()));
        }
    }

    // Метод для удаления файлов
    @DeleteMapping("/file")
    public ResponseEntity<Map<String, String>> deleteFile(@RequestParam String fileName, @RequestParam String fileType) {
        try {
            if (fileName == null || fileName.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Имя файла не может быть пустым"));
            }

            Path filePath;
            switch (fileType) {
                case "films":
                    filePath = Paths.get(POSTER_UPLOAD_DIR + fileName);
                    break;
                case "actors":
                    filePath = Paths.get(ACTOR_UPLOAD_DIR + fileName);
                    break;
                case "avatars":
                    filePath = Paths.get(AVATAR_UPLOAD_DIR + fileName);
                    break;
                default:
                    return ResponseEntity.badRequest().body(Map.of("error", "Неверный тип файла"));
            }

            if (Files.exists(filePath)) {
                Files.delete(filePath);
                return ResponseEntity.ok(Map.of("message", "Файл успешно удален"));
            } else {
                return ResponseEntity.notFound().build();
            }

        } catch (IOException e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(Map.of("error", "Ошибка удаления файла: " + e.getMessage()));
        }
    }
}