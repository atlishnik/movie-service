package com.server.movie_service.controller;

import com.server.movie_service.dto.ActorDTO;
import com.server.movie_service.dto.GenreDTO;
import com.server.movie_service.dto.MovieDTO;
import com.server.movie_service.entity.Movie;
import com.server.movie_service.service.MovieService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/movies")
@RequiredArgsConstructor
public class MovieController {

    private final MovieService movieService;

    @GetMapping
    public ResponseEntity<List<MovieDTO>> getAllMovies() {
        try {
            List<Movie> movies = movieService.getAllMovies();
            List<MovieDTO> movieDTOs = new ArrayList<>();

            for (Movie movie : movies) {
                movieDTOs.add(toDTOSafe(movie));
            }

            return ResponseEntity.ok(movieDTOs);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<MovieDTO> getMovieById(@PathVariable Long id) {
        return movieService.getMovieById(id)
                .map(this::toDTOSafe)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/search")
    public ResponseEntity<List<MovieDTO>> searchMovies(@RequestParam String query) {
        try {
            List<Movie> movies = movieService.searchMoviesByTitle(query);
            List<MovieDTO> movieDTOs = new ArrayList<>();

            for (Movie movie : movies) {
                movieDTOs.add(toDTOSafe(movie));
            }

            return ResponseEntity.ok(movieDTOs);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/popular")
    public ResponseEntity<List<MovieDTO>> getPopularMovies() {
        try {
            List<Movie> movies = movieService.getPopularMovies();
            List<MovieDTO> movieDTOs = new ArrayList<>();

            for (Movie movie : movies) {
                movieDTOs.add(toDTOSafe(movie));
            }

            return ResponseEntity.ok(movieDTOs);
        } catch (Exception e) {
            // Fallback: возвращаем все фильмы и фильтруем на клиенте
            return getAllMovies();
        }
    }

    @GetMapping("/new")
    public ResponseEntity<List<MovieDTO>> getNewMovies() {
        try {
            List<Movie> movies = movieService.getNewMovies();
            List<MovieDTO> movieDTOs = new ArrayList<>();

            for (Movie movie : movies) {
                movieDTOs.add(toDTOSafe(movie));
            }

            return ResponseEntity.ok(movieDTOs);
        } catch (Exception e) {
            // Fallback: возвращаем все фильмы и фильтруем на клиенте
            return getAllMovies();
        }
    }

    @GetMapping("/top-rated")
    public ResponseEntity<List<MovieDTO>> getTopRatedMovies() {
        try {
            List<Movie> movies = movieService.getTopRatedMovies();
            List<MovieDTO> movieDTOs = new ArrayList<>();

            for (Movie movie : movies) {
                movieDTOs.add(toDTOSafe(movie));
            }

            return ResponseEntity.ok(movieDTOs);
        } catch (Exception e) {
            // Fallback: возвращаем все фильмы и фильтруем на клиенте
            return getAllMovies();
        }
    }

    @GetMapping("/recommended")
    public ResponseEntity<List<MovieDTO>> getRecommendedMovies() {
        try {
            List<Movie> movies = movieService.getRecommendedMovies();
            List<MovieDTO> movieDTOs = new ArrayList<>();

            for (Movie movie : movies) {
                movieDTOs.add(toDTOSafe(movie));
            }

            return ResponseEntity.ok(movieDTOs);
        } catch (Exception e) {
            // Fallback: возвращаем все фильмы и фильтруем на клиенте
            return getAllMovies();
        }
    }

    @GetMapping("/country/{country}")
    public ResponseEntity<List<MovieDTO>> getMoviesByCountry(@PathVariable String country) {
        try {
            List<Movie> movies = movieService.getMoviesByCountry(country);
            List<MovieDTO> movieDTOs = new ArrayList<>();

            for (Movie movie : movies) {
                movieDTOs.add(toDTOSafe(movie));
            }

            return ResponseEntity.ok(movieDTOs);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @PostMapping
    public ResponseEntity<MovieDTO> createMovie(@RequestBody MovieDTO movieDTO) {
        try {
            Movie saved = movieService.saveMovieFromDTO(movieDTO);
            return ResponseEntity.ok(toDTOSafe(saved));
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<MovieDTO> updateMovie(@PathVariable Long id, @RequestBody MovieDTO movieDTO) {
        try {
            Movie saved = movieService.updateMovieFromDTO(id, movieDTO);
            return ResponseEntity.ok(toDTOSafe(saved));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMovie(@PathVariable Long id) {
        try {
            movieService.deleteMovie(id);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    // Безопасный метод преобразования - защита от ConcurrentModificationException
    private MovieDTO toDTOSafe(Movie movie) {
        if (movie == null) {
            return null;
        }

        // НЕ преобразуем posterUrl - оставляем как есть (относительный путь)
        // Фронтенд сам нормализует путь с помощью normalizeImageUrl

        // Создаем безопасные копии коллекций
        Set<GenreDTO> genreDTOs = createSafeGenreDTOSet(movie);
        Set<ActorDTO> actorDTOs = createSafeActorDTOSet(movie);

        return MovieDTO.builder()
                .movieId(movie.getMovieId())
                .title(movie.getTitle())
                .posterUrl(movie.getPosterUrl()) // Оставляем относительный путь
                .description(movie.getDescription())
                .releaseYear(movie.getReleaseYear())
                .country(movie.getCountry())
                .duration(movie.getDuration())
                .avgRating(movie.getAvgRating())
                .director(movie.getDirector() != null ? toDirectorDTOSafe(movie.getDirector()) : null)
                .genres(genreDTOs)
                .actors(actorDTOs)
                .build();
    }

    // Безопасное создание набора жанров
    private Set<GenreDTO> createSafeGenreDTOSet(Movie movie) {
        Set<GenreDTO> genreDTOs = new HashSet<>();
        if (movie.getGenres() != null) {
            try {
                // Создаем копию коллекции для безопасной итерации
                Set<com.server.movie_service.entity.Genre> genresCopy = new HashSet<>(movie.getGenres());
                for (com.server.movie_service.entity.Genre genre : genresCopy) {
                    if (genre != null) {
                        genreDTOs.add(toGenreDTOSafe(genre));
                    }
                }
            } catch (Exception e) {
                // В случае ошибки возвращаем пустой набор
                System.err.println("Ошибка при обработке жанров фильма " + movie.getTitle() + ": " + e.getMessage());
            }
        }
        return genreDTOs;
    }

    // Безопасное создание набора актеров
    private Set<ActorDTO> createSafeActorDTOSet(Movie movie) {
        Set<ActorDTO> actorDTOs = new HashSet<>();
        if (movie.getActors() != null) {
            try {
                // Создаем копию коллекции для безопасной итерации
                Set<com.server.movie_service.entity.Actor> actorsCopy = new HashSet<>(movie.getActors());
                for (com.server.movie_service.entity.Actor actor : actorsCopy) {
                    if (actor != null) {
                        actorDTOs.add(toActorDTOSafe(actor));
                    }
                }
            } catch (Exception e) {
                // В случае ошибки возвращаем пустой набор
                System.err.println("Ошибка при обработке актеров фильма " + movie.getTitle() + ": " + e.getMessage());
            }
        }
        return actorDTOs;
    }

    private com.server.movie_service.dto.DirectorDTO toDirectorDTOSafe(com.server.movie_service.entity.Director director) {
        if (director == null) {
            return null;
        }

        return com.server.movie_service.dto.DirectorDTO.builder()
                .directorId(director.getDirectorId())
                .fullName(director.getFullName())
                .birthDate(director.getBirthDate() != null ? director.getBirthDate().toString() : null)
                .country(director.getCountry())
                .build();
    }

    private com.server.movie_service.dto.ActorDTO toActorDTOSafe(com.server.movie_service.entity.Actor actor) {
        if (actor == null) {
            return null;
        }

        return com.server.movie_service.dto.ActorDTO.builder()
                .actorId(actor.getActorId())
                .fullName(actor.getFullName())
                .birthDate(actor.getBirthDate() != null ? actor.getBirthDate().toString() : null)
                .country(actor.getCountry())
                .photoUrl(actor.getPhotoUrl())
                .build();
    }

    private com.server.movie_service.dto.GenreDTO toGenreDTOSafe(com.server.movie_service.entity.Genre genre) {
        if (genre == null) {
            return null;
        }

        return com.server.movie_service.dto.GenreDTO.builder()
                .genreId(genre.getGenreId())
                .name(genre.getName())
                .build();
    }
}