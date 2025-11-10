package com.server.movie_service.dto;

import com.server.movie_service.entity.Actor;
import com.server.movie_service.entity.Director;
import com.server.movie_service.entity.Genre;
import lombok.*;

import java.util.Set;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MovieDTO {
    private Long movieId;
    private String title;
    private String posterUrl;
    private String description;
    private Integer releaseYear;
    private String country;
    private Integer duration;
    private Double avgRating;
    private Director director;
    private Set<Genre> genres;
    private Set<Actor> actors;
}