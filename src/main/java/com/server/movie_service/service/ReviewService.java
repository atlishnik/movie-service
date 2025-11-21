package com.server.movie_service.service;

import com.server.movie_service.entity.Review;
import com.server.movie_service.entity.Movie;
import com.server.movie_service.entity.User;
import java.util.List;
import java.util.Optional;

public interface ReviewService {
    List<Review> getReviewsByMovie(Movie movie);
    List<Review> getReviewsByUser(User user);
    List<Review> getReviewsByUserEmail(String email); // ДОБАВЬТЕ ЭТОТ МЕТОД
    Review saveReview(Review review);
    void deleteReview(Long id);
    Optional<Review> getUserReviewForMovie(User user, Movie movie);
    Optional<Review> getReviewById(Long id);
}