package com.server.movie_service.controller;

import com.server.movie_service.dto.MovieDTO;
import com.server.movie_service.entity.Movie;
import com.server.movie_service.service.MovieService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/movies")
@RequiredArgsConstructor
public class MovieController {

    private final MovieService movieService;

    @GetMapping
    public ResponseEntity<List<MovieDTO>> getAllMovies() {
        List<MovieDTO> movies = movieService.getAllMovies().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(movies);
    }

    @GetMapping("/{id}")
    public ResponseEntity<MovieDTO> getMovieById(@PathVariable Long id) {
        return movieService.getMovieById(id)
                .map(this::toDTO)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/search")
    public ResponseEntity<List<MovieDTO>> searchMovies(@RequestParam String title) {
        List<MovieDTO> movies = movieService.searchMoviesByTitle(title).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(movies);
    }

    @GetMapping("/country/{country}")
    public ResponseEntity<List<MovieDTO>> getMoviesByCountry(@PathVariable String country) {
        // Этот метод нужно добавить в MovieService и MovieRepository
        List<MovieDTO> movies = movieService.getAllMovies().stream()
                .filter(movie -> country.equalsIgnoreCase(movie.getCountry()))
                .map(this::toDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(movies);
    }

    @PostMapping
    public ResponseEntity<MovieDTO> createMovie(@RequestBody Movie movie) {
        Movie saved = movieService.saveMovie(movie);
        return ResponseEntity.ok(toDTO(saved));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MovieDTO> updateMovie(@PathVariable Long id, @RequestBody Movie movie) {
        movie.setMovieId(id);
        Movie saved = movieService.saveMovie(movie);
        return ResponseEntity.ok(toDTO(saved));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMovie(@PathVariable Long id) {
        movieService.deleteMovie(id);
        return ResponseEntity.noContent().build();
    }

    private MovieDTO toDTO(Movie movie) {
        return MovieDTO.builder()
                .movieId(movie.getMovieId())
                .title(movie.getTitle())
                .posterUrl(movie.getPosterUrl())
                .description(movie.getDescription())
                .releaseYear(movie.getReleaseYear())
                .country(movie.getCountry())
                .duration(movie.getDuration())
                .avgRating(movie.getAvgRating())
                .director(movie.getDirector())
                .genres(movie.getGenres())
                .actors(movie.getActors())
                .build();
    }
}