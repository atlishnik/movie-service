package com.server.movie_service.service;

import com.server.movie_service.entity.Director;
import java.util.List;
import java.util.Optional;

public interface DirectorService {
    Director createDirector(Director director);
    Director updateDirector(Long id, Director director);
    void deleteDirector(Long id);
    List<Director> getAllDirectors();
    Optional<Director> getDirectorById(Long id);
}