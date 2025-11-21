package com.server.movie_service.controller;

import com.server.movie_service.entity.Actor;
import com.server.movie_service.entity.Movie;
import com.server.movie_service.service.ActorService;
import com.server.movie_service.service.MovieService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {

    private final MovieService movieService;
    private final ActorService actorService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> searchAll(@RequestParam String query) {
        Map<String, Object> results = new HashMap<>();

        // Поиск фильмов
        List<Movie> movies = movieService.searchMoviesByTitle(query);
        results.put("movies", movies);

        // Поиск актёров
        List<Actor> actors = actorService.searchActorsByName(query);
        results.put("actors", actors);

        return ResponseEntity.ok(results);
    }
}