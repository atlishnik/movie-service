package com.server.movie_service.service.impl;

import com.server.movie_service.entity.Review;
import com.server.movie_service.entity.Movie;
import com.server.movie_service.entity.User;
import com.server.movie_service.repository.ReviewRepository;
import com.server.movie_service.service.ReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ReviewServiceImpl implements ReviewService {

    private final ReviewRepository reviewRepository;

    @Override
    public List<Review> getReviewsByMovie(Movie movie) {
        return reviewRepository.findByMovie(movie);
    }

    @Override
    public List<Review> getReviewsByUser(User user) {
        return reviewRepository.findByUser(user);
    }

    // ДОБАВЬТЕ ЭТУ РЕАЛИЗАЦИЮ
    @Override
    public List<Review> getReviewsByUserEmail(String email) {
        return reviewRepository.findByUserEmail(email);
    }

    @Override
    public Review saveReview(Review review) {
        return reviewRepository.save(review);
    }

    @Override
    public void deleteReview(Long id) {
        reviewRepository.deleteById(id);
    }

    @Override
    public Optional<Review> getUserReviewForMovie(User user, Movie movie) {
        return reviewRepository.findByUserAndMovie(user, movie);
    }

    @Override
    public Optional<Review> getReviewById(Long id) {
        return reviewRepository.findById(id);
    }
}