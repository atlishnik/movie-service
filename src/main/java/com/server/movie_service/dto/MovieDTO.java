package com.server.movie_service.dto;

import lombok.*;

import java.util.Set;
import java.util.List;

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
    private DirectorDTO director;
    private Set<GenreDTO> genres;
    private Set<ActorDTO> actors;

    // Поля для создания/обновления из админки
    private String directorName;
    private List<String> genreNames;
    private List<String> actorNames;
}