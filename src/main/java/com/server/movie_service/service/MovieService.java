package com.server.movie_service.service;

import com.server.movie_service.dto.MovieDTO;
import com.server.movie_service.entity.Movie;
import java.util.List;
import java.util.Optional;

public interface MovieService {
    List<Movie> getAllMovies();
    Optional<Movie> getMovieById(Long id);
    List<Movie> searchMoviesByTitle(String title);
    List<Movie> getMoviesByCountry(String country);
    List<Movie> getMoviesByGenre(String genreName);
    List<Movie> getMoviesByDirector(String directorName);

    // Добавляем новые методы
    List<Movie> getPopularMovies();
    List<Movie> getNewMovies();
    List<Movie> getTopRatedMovies();
    List<Movie> getRecommendedMovies();

    Movie saveMovie(Movie movie);
    Movie saveMovieFromDTO(MovieDTO movieDTO);
    Movie updateMovieFromDTO(Long id, MovieDTO movieDTO);
    void deleteMovie(Long id);
}