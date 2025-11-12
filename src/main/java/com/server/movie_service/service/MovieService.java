package com.server.movie_service.service;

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
    Movie saveMovie(Movie movie);
    void deleteMovie(Long id);
}
