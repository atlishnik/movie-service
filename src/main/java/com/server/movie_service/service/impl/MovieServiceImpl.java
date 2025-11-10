package com.server.movie_service.service.impl;

import com.server.movie_service.entity.Movie;
import com.server.movie_service.repository.MovieRepository;
import com.server.movie_service.service.MovieService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class MovieServiceImpl implements MovieService {

    private final MovieRepository movieRepository;

    @Override
    public List<Movie> getAllMovies() {
        return movieRepository.findAll();
    }

    @Override
    public Optional<Movie> getMovieById(Long id) {
        return movieRepository.findById(id);
    }

    @Override
    public List<Movie> searchMoviesByTitle(String title) {
        return movieRepository.findByTitleContainingIgnoreCase(title);
    }

    @Override
    public List<Movie> getMoviesByCountry(String country) {
        return movieRepository.findByCountry(country);
    }

    @Override
    public List<Movie> getMoviesByGenre(String genreName) {
        return movieRepository.findByGenresName(genreName);
    }

    @Override
    public List<Movie> getMoviesByDirector(String directorName) {
        return movieRepository.findByDirectorFullNameContainingIgnoreCase(directorName);
    }

    @Override
    public Movie saveMovie(Movie movie) {
        return movieRepository.save(movie);
    }

    @Override
    public void deleteMovie(Long id) {
        movieRepository.deleteById(id);
    }
}