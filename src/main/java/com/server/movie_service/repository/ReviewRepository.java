package com.server.movie_service.repository;

import com.server.movie_service.entity.Review;
import com.server.movie_service.entity.Movie;
import com.server.movie_service.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByMovie(Movie movie);
    List<Review> findByUser(User user);
    Optional<Review> findByUserAndMovie(User user, Movie movie);

    // ДОБАВЬТЕ ЭТОТ МЕТОД
    @Query("SELECT r FROM Review r WHERE r.user.email = :email")
    List<Review> findByUserEmail(@Param("email") String email);
}