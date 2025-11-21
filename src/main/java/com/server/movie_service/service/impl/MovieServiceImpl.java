package com.server.movie_service.service.impl;

import com.server.movie_service.dto.MovieDTO;
import com.server.movie_service.entity.Actor;
import com.server.movie_service.entity.Director;
import com.server.movie_service.entity.Genre;
import com.server.movie_service.entity.Movie;
import com.server.movie_service.repository.ActorRepository;
import com.server.movie_service.repository.DirectorRepository;
import com.server.movie_service.repository.GenreRepository;
import com.server.movie_service.repository.MovieRepository;
import com.server.movie_service.service.MovieService;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class MovieServiceImpl implements MovieService {

    private final MovieRepository movieRepository;
    private final DirectorRepository directorRepository;
    private final GenreRepository genreRepository;
    private final ActorRepository actorRepository;

    @Override
    public List<Movie> getAllMovies() {
        try {
            List<Movie> movies = movieRepository.findAll();
            movies.forEach(this::processPosterUrl);
            return movies;
        } catch (Exception e) {
            System.err.println("Ошибка при загрузке всех фильмов: " + e.getMessage());
            return new ArrayList<>();
        }
    }

    @Override
    public Optional<Movie> getMovieById(Long id) {
        try {
            return movieRepository.findById(id)
                    .map(this::processPosterUrl);
        } catch (Exception e) {
            System.err.println("Ошибка при загрузке фильма по ID " + id + ": " + e.getMessage());
            return Optional.empty();
        }
    }

    @Override
    public List<Movie> searchMoviesByTitle(String title) {
        try {
            List<Movie> movies = movieRepository.findByTitleContainingIgnoreCase(title);
            movies.forEach(this::processPosterUrl);
            return movies;
        } catch (Exception e) {
            System.err.println("Ошибка при поиске фильмов по названию '" + title + "': " + e.getMessage());
            return new ArrayList<>();
        }
    }

    @Override
    public List<Movie> getMoviesByCountry(String country) {
        try {
            List<Movie> movies = movieRepository.findByCountry(country);
            movies.forEach(this::processPosterUrl);
            return movies;
        } catch (Exception e) {
            System.err.println("Ошибка при загрузке фильмов по стране '" + country + "': " + e.getMessage());
            return new ArrayList<>();
        }
    }

    @Override
    public List<Movie> getMoviesByGenre(String genreName) {
        try {
            List<Movie> movies = movieRepository.findByGenresName(genreName);
            movies.forEach(this::processPosterUrl);
            return movies;
        } catch (Exception e) {
            System.err.println("Ошибка при загрузке фильмов по жанру '" + genreName + "': " + e.getMessage());
            return new ArrayList<>();
        }
    }

    @Override
    public List<Movie> getMoviesByDirector(String directorName) {
        try {
            List<Movie> movies = movieRepository.findByDirectorFullNameContainingIgnoreCase(directorName);
            movies.forEach(this::processPosterUrl);
            return movies;
        } catch (Exception e) {
            System.err.println("Ошибка при загрузке фильмов по режиссеру '" + directorName + "': " + e.getMessage());
            return new ArrayList<>();
        }
    }

    @Override
    public List<Movie> getPopularMovies() {
        try {
            List<Movie> movies = movieRepository.findPopularMovies();
            movies.forEach(this::processPosterUrl);
            return movies;
        } catch (Exception e) {
            System.err.println("Ошибка при загрузке популярных фильмов: " + e.getMessage());
            // Fallback: возвращаем пустой список
            return new ArrayList<>();
        }
    }

    @Override
    public List<Movie> getNewMovies() {
        try {
            List<Movie> movies = movieRepository.findNewMovies();
            movies.forEach(this::processPosterUrl);
            return movies;
        } catch (Exception e) {
            System.err.println("Ошибка при загрузке новых фильмов: " + e.getMessage());
            // Fallback: возвращаем пустой список
            return new ArrayList<>();
        }
    }

    @Override
    public List<Movie> getTopRatedMovies() {
        try {
            List<Movie> movies = movieRepository.findTopRatedMovies();
            movies.forEach(this::processPosterUrl);
            return movies;
        } catch (Exception e) {
            System.err.println("Ошибка при загрузке топ-фильмов: " + e.getMessage());
            // Fallback: возвращаем пустой список
            return new ArrayList<>();
        }
    }

    @Override
    public List<Movie> getRecommendedMovies() {
        try {
            List<Movie> movies = movieRepository.findRecommendedMovies();
            movies.forEach(this::processPosterUrl);
            return movies;
        } catch (Exception e) {
            System.err.println("Ошибка при загрузке рекомендованных фильмов: " + e.getMessage());
            // Fallback: возвращаем пустой список
            return new ArrayList<>();
        }
    }

    @Override
    public Movie saveMovie(Movie movie) {
        try {
            return movieRepository.save(movie);
        } catch (Exception e) {
            System.err.println("Ошибка при сохранении фильма: " + e.getMessage());
            throw new RuntimeException("Не удалось сохранить фильм");
        }
    }

    @Override
    public void deleteMovie(Long id) {
        try {
            movieRepository.deleteById(id);
        } catch (Exception e) {
            System.err.println("Ошибка при удалении фильма с ID " + id + ": " + e.getMessage());
            throw new RuntimeException("Не удалось удалить фильм");
        }
    }

    @Override
    @Transactional
    public Movie saveMovieFromDTO(MovieDTO movieDTO) {
        try {
            Movie movie = new Movie();
            return updateMovieFromDTO(movie, movieDTO);
        } catch (Exception e) {
            System.err.println("Ошибка при создании фильма из DTO: " + e.getMessage());
            throw new RuntimeException("Не удалось создать фильм");
        }
    }

    @Override
    @Transactional
    public Movie updateMovieFromDTO(Long id, MovieDTO movieDTO) {
        try {
            return movieRepository.findById(id)
                    .map(existingMovie -> updateMovieFromDTO(existingMovie, movieDTO))
                    .orElseThrow(() -> new RuntimeException("Movie not found with id: " + id));
        } catch (Exception e) {
            System.err.println("Ошибка при обновлении фильма с ID " + id + ": " + e.getMessage());
            throw new RuntimeException("Не удалось обновить фильм");
        }
    }

    // В метод updateMovieFromDTO добавьте обработку актёров:
    private Movie updateMovieFromDTO(Movie movie, MovieDTO movieDTO) {
        try {
            movie.setTitle(movieDTO.getTitle());
            movie.setDescription(movieDTO.getDescription());
            movie.setReleaseYear(movieDTO.getReleaseYear());
            movie.setCountry(movieDTO.getCountry());
            movie.setDuration(movieDTO.getDuration());
            movie.setPosterUrl(movieDTO.getPosterUrl());

            // Обработка режиссера
            processDirector(movie, movieDTO);

            // Обработка жанров
            processGenres(movie, movieDTO);

            // Обработка актеров - ТЕПЕРЬ СВЯЗЬ УСТАНАВЛИВАЕТСЯ ЗДЕСЬ
            processActors(movie, movieDTO);

            processPosterUrl(movie);
            return movieRepository.save(movie);
        } catch (Exception e) {
            System.err.println("Ошибка при обновлении фильма из DTO: " + e.getMessage());
            throw new RuntimeException("Ошибка обновления фильма");
        }
    }

    private void processDirector(Movie movie, MovieDTO movieDTO) {
        if (movieDTO.getDirectorName() != null && !movieDTO.getDirectorName().trim().isEmpty()) {
            try {
                Director director = directorRepository.findByFullNameContainingIgnoreCase(movieDTO.getDirectorName())
                        .stream()
                        .findFirst()
                        .orElseGet(() -> {
                            Director newDirector = new Director();
                            newDirector.setFullName(movieDTO.getDirectorName().trim());
                            return directorRepository.save(newDirector);
                        });
                movie.setDirector(director);
            } catch (Exception e) {
                System.err.println("Ошибка при обработке режиссера: " + e.getMessage());
                movie.setDirector(null);
            }
        } else {
            movie.setDirector(null);
        }
    }

    private void processGenres(Movie movie, MovieDTO movieDTO) {
        if (movieDTO.getGenreNames() != null && !movieDTO.getGenreNames().isEmpty()) {
            try {
                Set<Genre> genres = new HashSet<>();
                for (String genreName : movieDTO.getGenreNames()) {
                    if (genreName != null && !genreName.trim().isEmpty()) {
                        Genre genre = genreRepository.findByName(genreName.trim())
                                .orElseGet(() -> {
                                    Genre newGenre = new Genre();
                                    newGenre.setName(genreName.trim());
                                    return genreRepository.save(newGenre);
                                });
                        genres.add(genre);
                    }
                }
                movie.setGenres(genres);
            } catch (Exception e) {
                System.err.println("Ошибка при обработке жанров: " + e.getMessage());
                movie.setGenres(new HashSet<>());
            }
        } else {
            movie.setGenres(new HashSet<>());
        }
    }

    private void processActors(Movie movie, MovieDTO movieDTO) {
        if (movieDTO.getActorNames() != null && !movieDTO.getActorNames().isEmpty()) {
            try {
                Set<Actor> actors = new HashSet<>();
                for (String actorName : movieDTO.getActorNames()) {
                    if (actorName != null && !actorName.trim().isEmpty()) {
                        Actor actor = actorRepository.findByFullNameContainingIgnoreCase(actorName.trim())
                                .stream()
                                .findFirst()
                                .orElseGet(() -> {
                                    Actor newActor = new Actor();
                                    newActor.setFullName(actorName.trim());
                                    return actorRepository.save(newActor);
                                });
                        actors.add(actor);
                    }
                }
                movie.setActors(actors);
            } catch (Exception e) {
                System.err.println("Ошибка при обработке актеров: " + e.getMessage());
                movie.setActors(new HashSet<>());
            }
        } else {
            movie.setActors(new HashSet<>());
        }
    }

    private Movie processPosterUrl(Movie movie) {
        if (movie == null) return movie;

        String posterUrl = movie.getPosterUrl();

        // Если URL пустой или некорректный, устанавливаем дефолтный
        if (posterUrl == null || posterUrl.trim().isEmpty() ||
                "null".equals(posterUrl) || "undefined".equals(posterUrl)) {
            movie.setPosterUrl("default-poster.jpg");
            return movie;
        }

        // Если это внешний URL, оставляем без изменений
        if (posterUrl.startsWith("http://") || posterUrl.startsWith("https://")) {
            return movie;
        }

        // Если это старый формат с путями, извлекаем только имя файла
        if (posterUrl.contains("/")) {
            String[] pathParts = posterUrl.split("/");
            String fileName = pathParts[pathParts.length - 1];
            movie.setPosterUrl(fileName);
        }

        return movie;
    }
}