package com.server.movie_service.controller;

import com.server.movie_service.dto.ReviewDTO;
import com.server.movie_service.entity.Movie;
import com.server.movie_service.entity.Review;
import com.server.movie_service.entity.Role;
import com.server.movie_service.entity.User;
import com.server.movie_service.service.MovieService;
import com.server.movie_service.service.ReviewService;
import com.server.movie_service.service.UserService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;
    private final MovieService movieService;
    private final UserService userService;

    // Получить все отзывы к фильму
    @GetMapping("/movie/{movieId}")
    public ResponseEntity<List<ReviewDTO>> getReviewsByMovie(@PathVariable Long movieId) {
        return movieService.getMovieById(movieId)
                .map(movie -> {
                    List<ReviewDTO> reviews = reviewService.getReviewsByMovie(movie)
                            .stream()
                            .map(this::toDTO)
                            .collect(Collectors.toList());
                    return ResponseEntity.ok(reviews);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // Получить все отзывы пользователя
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<ReviewDTO>> getReviewsByUser(@PathVariable Long userId) {
        return userService.getUserById(userId)
                .map(user -> {
                    List<ReviewDTO> reviews = reviewService.getReviewsByUser(user)
                            .stream()
                            .map(this::toDTO)
                            .collect(Collectors.toList());
                    return ResponseEntity.ok(reviews);
                })
                .orElse(ResponseEntity.notFound().build());
    }



    // Получить отзыв текущего пользователя для конкретного фильма
    @GetMapping("/movie/{movieId}/my")
    public ResponseEntity<ReviewDTO> getMyReviewForMovie(@PathVariable Long movieId,
                                                         Authentication authentication) {
        try {
            String username = authentication.getName();
            User user = userService.getUserByLoginOrEmail(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Movie movie = movieService.getMovieById(movieId)
                    .orElseThrow(() -> new RuntimeException("Movie not found"));

            Optional<Review> review = reviewService.getUserReviewForMovie(user, movie);
            return review.map(value -> ResponseEntity.ok(toDTO(value)))
                    .orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }

    @GetMapping("/user")
    public ResponseEntity<List<Review>> getUserReviews(HttpSession session) {
        try {
            String userEmail = (String) session.getAttribute("email");
            if (userEmail == null) {
                return ResponseEntity.status(401).build();
            }

            List<Review> userReviews = reviewService.getReviewsByUserEmail(userEmail);
            return ResponseEntity.ok(userReviews);
        } catch (Exception e) {
            System.err.println("Ошибка при получении отзывов пользователя: " + e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    // Создать новый отзыв
    @PostMapping
    public ResponseEntity<ReviewDTO> createReview(@RequestBody ReviewDTO dto,
                                                  Authentication authentication) {
        try {
            String username = authentication.getName();
            User user = userService.getUserByLoginOrEmail(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Movie movie = movieService.getMovieById(dto.getMovieId())
                    .orElseThrow(() -> new RuntimeException("Movie not found"));

            // Проверяем, есть ли уже отзыв от этого пользователя на этот фильм
            Optional<Review> existingReview = reviewService.getUserReviewForMovie(user, movie);

            if (existingReview.isPresent()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(toDTO(existingReview.get()));
            }

            Review review = Review.builder()
                    .user(user)
                    .movie(movie)
                    .rating(dto.getRating())
                    .reviewText(dto.getReviewText())
                    .build();

            Review saved = reviewService.saveReview(review);
            return ResponseEntity.ok(toDTO(saved));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // Обновить существующий отзыв
    @PutMapping("/{id}")
    public ResponseEntity<ReviewDTO> updateReview(@PathVariable Long id,
                                                  @RequestBody ReviewDTO dto,
                                                  Authentication authentication) {
        try {
            String username = authentication.getName();
            User currentUser = userService.getUserByLoginOrEmail(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Review review = reviewService.getReviewById(id)
                    .orElseThrow(() -> new RuntimeException("Review not found"));

            // Проверяем, что отзыв принадлежит текущему пользователю
            if (!review.getUser().getId().equals(currentUser.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            review.setRating(dto.getRating());
            review.setReviewText(dto.getReviewText());

            Review saved = reviewService.saveReview(review);
            return ResponseEntity.ok(toDTO(saved));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // Удалить отзыв (только свой отзыв или админ)
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReview(@PathVariable Long id, Authentication authentication) {
        try {
            String username = authentication.getName();
            User currentUser = userService.getUserByLoginOrEmail(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Review review = reviewService.getReviewById(id)
                    .orElseThrow(() -> new RuntimeException("Review not found"));

            // Проверяем права: пользователь может удалять только свои отзывы, админ - любые
            if (!review.getUser().getId().equals(currentUser.getId()) &&
                    !currentUser.getRole().equals(Role.ADMIN)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            reviewService.deleteReview(id);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // Вспомогательный метод для преобразования
    private ReviewDTO toDTO(Review review) {
        return ReviewDTO.builder()
                .reviewId(review.getReviewId())
                .userId(review.getUser().getId())
                .userLogin(review.getUser().getLogin())
                .movieId(review.getMovie().getMovieId()) // Это поле критически важно
                .rating(review.getRating())
                .reviewText(review.getReviewText())
                .createdAt(review.getCreatedAt())
                .build();
    }
}