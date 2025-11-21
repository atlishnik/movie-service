package com.server.movie_service.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "actor")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Actor {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long actorId;

    @Column(nullable = false, length = 100)
    private String fullName;

    private LocalDate birthDate;
    private String country;
    private String photoUrl;

    // Исправленная связь с фильмами
    @ManyToMany(mappedBy = "actors")
    @JsonIgnore
    @Builder.Default
    private Set<Movie> movies = new HashSet<>();
}