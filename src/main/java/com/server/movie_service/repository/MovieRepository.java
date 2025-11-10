package com.server.movie_service.repository;

import com.server.movie_service.entity.Movie;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MovieRepository extends JpaRepository<Movie, Long> {
    List<Movie> findByTitleContainingIgnoreCase(String title);
    List<Movie> findByCountry(String country);
    List<Movie> findByGenresName(String genreName);
    List<Movie> findByDirectorFullNameContainingIgnoreCase(String directorName);
}