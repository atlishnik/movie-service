package com.server.movie_service.service.impl;

import com.server.movie_service.entity.Director;
import com.server.movie_service.repository.DirectorRepository;
import com.server.movie_service.service.DirectorService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class DirectorServiceImpl implements DirectorService {

    private final DirectorRepository directorRepository;

    @Override
    public Director createDirector(Director director) {
        return directorRepository.save(director);
    }

    @Override
    public Director updateDirector(Long id, Director director) {
        Director existing = directorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Режиссёр не найден"));
        existing.setFullName(director.getFullName());
        existing.setBirthDate(director.getBirthDate());
        existing.setCountry(director.getCountry());
        return directorRepository.save(existing);
    }

    @Override
    public void deleteDirector(Long id) {
        if (!directorRepository.existsById(id)) {
            throw new RuntimeException("Режиссёр не найден");
        }
        directorRepository.deleteById(id);
    }

    @Override
    public List<Director> getAllDirectors() {
        return directorRepository.findAll();
    }

    @Override
    public Optional<Director> getDirectorById(Long id) {
        return directorRepository.findById(id);
    }
}
