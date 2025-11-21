package com.server.movie_service.repository;

import com.server.movie_service.entity.Movie;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MovieRepository extends JpaRepository<Movie, Long> {
    List<Movie> findByTitleContainingIgnoreCase(String title);
    List<Movie> findByCountry(String country);
    List<Movie> findByGenresName(String genreName);
    List<Movie> findByDirectorFullNameContainingIgnoreCase(String directorName);

    // Упрощенные запросы без сложных условий
    @Query("SELECT m FROM Movie m WHERE m.avgRating > 4.0 ORDER BY m.avgRating DESC")
    List<Movie> findPopularMovies();

    @Query("SELECT m FROM Movie m ORDER BY m.releaseYear DESC")
    List<Movie> findNewMovies();

    @Query("SELECT m FROM Movie m WHERE m.avgRating IS NOT NULL ORDER BY m.avgRating DESC")
    List<Movie> findTopRatedMovies();

    @Query("SELECT m FROM Movie m WHERE m.avgRating > 3.5 ORDER BY m.avgRating DESC")
    List<Movie> findRecommendedMovies();
}