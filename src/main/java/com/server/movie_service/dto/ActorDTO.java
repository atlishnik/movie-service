package com.server.movie_service.dto;

import lombok.*;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActorDTO {
    private Long actorId;
    private String fullName;
    private LocalDate birthDate;
    private String country;
}