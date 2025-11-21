package com.server.movie_service.service.impl;

import com.server.movie_service.dto.GenreDTO;
import com.server.movie_service.entity.Genre;
import com.server.movie_service.repository.GenreRepository;
import com.server.movie_service.service.GenreService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class GenreServiceImpl implements GenreService {

    private final GenreRepository genreRepository;

    @Override
    public Genre createGenre(Genre genre) {
        if (genreRepository.existsByName(genre.getName())) {
            throw new RuntimeException("Жанр с таким названием уже существует");
        }
        return genreRepository.save(genre);
    }

    @Override
    public Genre updateGenre(Long id, Genre genre) {
        Genre existing = genreRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Жанр не найден"));
        existing.setName(genre.getName());
        return genreRepository.save(existing);
    }

    @Override
    public void deleteGenre(Long id) {
        if (!genreRepository.existsById(id)) {
            throw new RuntimeException("Жанр не найден");
        }
        genreRepository.deleteById(id);
    }

    @Override
    public List<Genre> getAllGenres() {
        return genreRepository.findAll();
    }

    @Override
    public Optional<Genre> getGenreById(Long id) {
        return genreRepository.findById(id);
    }

    @Override
    public GenreDTO convertToDTO(Genre genre) {
        return GenreDTO.builder()
                .genreId(genre.getGenreId())
                .name(genre.getName())
                .build();
    }

    @Override
    public Genre convertToEntity(GenreDTO genreDTO) {
        return Genre.builder()
                .genreId(genreDTO.getGenreId())
                .name(genreDTO.getName())
                .build();
    }
}