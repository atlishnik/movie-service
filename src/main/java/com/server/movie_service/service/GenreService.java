package com.server.movie_service.service;

import com.server.movie_service.dto.GenreDTO;
import com.server.movie_service.entity.Genre;

import java.util.List;
import java.util.Optional;

public interface GenreService {
    Genre createGenre(Genre genre);
    Genre updateGenre(Long id, Genre genre);
    void deleteGenre(Long id);
    List<Genre> getAllGenres();
    Optional<Genre> getGenreById(Long id);
    GenreDTO convertToDTO(Genre genre);
    Genre convertToEntity(GenreDTO genreDTO);
}