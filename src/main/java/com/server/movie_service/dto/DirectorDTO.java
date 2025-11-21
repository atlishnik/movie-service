package com.server.movie_service.dto;

import lombok.*;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DirectorDTO {
    private Long directorId;
    private String fullName; // измените name на fullName
    private String birthDate;
    private String country;
}