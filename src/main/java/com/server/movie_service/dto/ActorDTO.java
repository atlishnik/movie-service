package com.server.movie_service.dto;

import lombok.*;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActorDTO {
    private Long actorId;
    private String fullName;
    private String birthDate;
    private String country;
    private String photoUrl;

    // УБИРАЕМ поле movieTitles - фильмы теперь указываются только при добавлении фильма
    // private List<String> movieTitles;
}