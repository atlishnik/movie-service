package com.server.movie_service.controller;

import com.server.movie_service.dto.ReviewDTO;
import com.server.movie_service.entity.Movie;
import com.server.movie_service.entity.Review;
import com.server.movie_service.entity.User;
import com.server.movie_service.service.MovieService;
import com.server.movie_service.service.ReviewService;
import com.server.movie_service.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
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

    // Добавить или обновить отзыв
    @PostMapping
    public ResponseEntity<ReviewDTO> createOrUpdateReview(@RequestBody ReviewDTO dto) {
        User user = userService.getUserById(dto.getUserId()).orElse(null);
        Movie movie = movieService.getMovieById(dto.getMovieId()).orElse(null);
        if (user == null || movie == null) return ResponseEntity.badRequest().build();

        Review review = Review.builder()
                .reviewId(dto.getReviewId())
                .user(user)
                .movie(movie)
                .rating(dto.getRating())
                .reviewText(dto.getReviewText())
                .build();

        Review saved = reviewService.saveReview(review);
        return ResponseEntity.ok(toDTO(saved));
    }

    // Удалить отзыв
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReview(@PathVariable Long id) {
        reviewService.deleteReview(id);
        return ResponseEntity.noContent().build();
    }

    // --- Вспомогательный метод для преобразования ---
    private ReviewDTO toDTO(Review review) {
        return ReviewDTO.builder()
                .reviewId(review.getReviewId())
                .userId(review.getUser().getId())
                .movieId(review.getMovie().getMovieId())
                .rating(review.getRating())
                .reviewText(review.getReviewText())
                .createdAt(review.getCreatedAt())
                .build();
    }
}
