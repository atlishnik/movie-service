package com.server.movie_service.controller;

import com.server.movie_service.dto.ActorDTO;
import com.server.movie_service.dto.GenreDTO;
import com.server.movie_service.dto.MovieDTO;
import com.server.movie_service.entity.Actor;
import com.server.movie_service.entity.Movie;
import com.server.movie_service.service.ActorService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/actors")
@RequiredArgsConstructor
public class ActorController {

    private final ActorService actorService;

    @GetMapping
    public ResponseEntity<List<ActorDTO>> getAllActors() {
        try {
            List<ActorDTO> actors = actorService.getAllActors().stream()
                    .map(this::toSafeDTO)
                    .collect(Collectors.toList());
            return ResponseEntity.ok(actors);
        } catch (Exception e) {
            return ResponseEntity.ok(new ArrayList<>());
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<ActorDTO> getActorById(@PathVariable Long id) {
        return actorService.getActorById(id)
                .map(this::toSafeDTO)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/search")
    public ResponseEntity<List<ActorDTO>> searchActors(@RequestParam String name) {
        try {
            List<ActorDTO> actors = actorService.searchActorsByName(name).stream()
                    .map(this::toSafeDTO)
                    .collect(Collectors.toList());
            return ResponseEntity.ok(actors);
        } catch (Exception e) {
            return ResponseEntity.ok(new ArrayList<>());
        }
    }

    @GetMapping("/{id}/movies")
    public ResponseEntity<List<MovieDTO>> getActorMovies(@PathVariable Long id) {
        try {
            Optional<Actor> actorOpt = actorService.getActorById(id);
            if (actorOpt.isEmpty()) {
                return ResponseEntity.notFound().build();
            }

            Actor actor = actorOpt.get();
            Set<Movie> movies = actor.getMovies();

            // Используем существующий MovieDTO
            List<MovieDTO> movieDTOs = movies.stream()
                    .map(movie -> {
                        // Создаем безопасный набор жанров
                        Set<GenreDTO> genreDTOs = new HashSet<>();
                        if (movie.getGenres() != null) {
                            for (com.server.movie_service.entity.Genre genre : movie.getGenres()) {
                                if (genre != null) {
                                    genreDTOs.add(GenreDTO.builder()
                                            .genreId(genre.getGenreId())
                                            .name(genre.getName())
                                            .build());
                                }
                            }
                        }

                        return MovieDTO.builder()
                                .movieId(movie.getMovieId())
                                .title(movie.getTitle())
                                .posterUrl(movie.getPosterUrl())
                                .releaseYear(movie.getReleaseYear())
                                .avgRating(movie.getAvgRating())
                                .genres(genreDTOs)
                                .build();
                    })
                    .collect(Collectors.toList());

            return ResponseEntity.ok(movieDTOs);
        } catch (Exception e) {
            System.err.println("Ошибка при загрузке фильмов актёра: " + e.getMessage());
            return ResponseEntity.ok(new ArrayList<>()); // Возвращаем пустой список вместо ошибки
        }
    }

    // Существующий метод для создания актёра через сущность
    @PostMapping
    public ResponseEntity<ActorDTO> createActor(@RequestBody Actor actor) {
        Actor saved = actorService.saveActor(actor);
        return ResponseEntity.ok(toSafeDTO(saved));
    }

    // УПРОЩЕННЫЙ метод для создания актёра через DTO - без фильмов
    @PostMapping("/dto")
    public ResponseEntity<?> createActorFromDTO(@RequestBody ActorDTO actorDTO) {
        try {
            Actor saved = actorService.saveActorFromDTO(actorDTO);
            return ResponseEntity.ok(toSafeDTO(saved));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("{\"message\": \"Ошибка создания актёра: " + e.getMessage() + "\"}");
        }
    }

    // Существующий метод для обновления актёра через сущность
    @PutMapping("/{id}")
    public ResponseEntity<ActorDTO> updateActor(@PathVariable Long id, @RequestBody Actor actor) {
        actor.setActorId(id);
        Actor saved = actorService.saveActor(actor);
        return ResponseEntity.ok(toSafeDTO(saved));
    }

    // УПРОЩЕННЫЙ метод для обновления актёра через DTO - без фильмов
    @PutMapping("/dto/{id}")
    public ResponseEntity<?> updateActorFromDTO(@PathVariable Long id, @RequestBody ActorDTO actorDTO) {
        try {
            Actor saved = actorService.updateActorFromDTO(id, actorDTO);
            return ResponseEntity.ok(toSafeDTO(saved));
        } catch (RuntimeException e) {
            return ResponseEntity.status(404).body("{\"message\": \"" + e.getMessage() + "\"}");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("{\"message\": \"Ошибка обновления актёра: " + e.getMessage() + "\"}");
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteActor(@PathVariable Long id) {
        actorService.deleteActor(id);
        return ResponseEntity.noContent().build();
    }

    // Безопасный метод преобразования в DTO - только основные поля
    private ActorDTO toSafeDTO(Actor actor) {
        return ActorDTO.builder()
                .actorId(actor.getActorId())
                .fullName(actor.getFullName())
                .birthDate(actor.getBirthDate() != null ? actor.getBirthDate().toString() : null)
                .country(actor.getCountry())
                .photoUrl(actor.getPhotoUrl())
                .build();
    }
}