CREATE DATABASE movies_service
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE movies_service;

-- ==============================
-- Таблица пользователей (BIGINT)
-- ==============================
CREATE TABLE user (
    user_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(255),
    about TEXT,
    registration_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    role ENUM('USER', 'ADMIN') DEFAULT 'USER',
    CHECK (username <> '')
);

-- ==============================
-- Таблица жанров (BIGINT)
-- ==============================
CREATE TABLE genre (
    genre_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- ==============================
-- Таблица режиссёров (BIGINT)
-- ==============================
CREATE TABLE director (
    director_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    birth_date DATE,
    country VARCHAR(50)
);

-- ==============================
-- Таблица актёров (BIGINT)
-- ==============================
CREATE TABLE actor (
    actor_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    birth_date DATE,
    country VARCHAR(50)
);

-- ==============================
-- Таблица фильмов (BIGINT)
-- ==============================
CREATE TABLE movie (
    movie_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    poster_url VARCHAR(255),
    description TEXT,
    release_year YEAR,
    country VARCHAR(100),
    duration INT, -- в минутах
    director_id BIGINT,
    avg_rating DECIMAL(3,2) DEFAULT 0.00,
    FOREIGN KEY (director_id) REFERENCES director(director_id)
        ON DELETE SET NULL ON UPDATE CASCADE
);

-- ==============================
-- Таблица связи "фильм ↔ жанры" (BIGINT)
-- ==============================
CREATE TABLE movie_genre (
    movie_id BIGINT NOT NULL,
    genre_id BIGINT NOT NULL,
    PRIMARY KEY (movie_id, genre_id),
    FOREIGN KEY (movie_id) REFERENCES movie(movie_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (genre_id) REFERENCES genre(genre_id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ==============================
-- Таблица связи "фильм ↔ актёры" (BIGINT)
-- ==============================
CREATE TABLE movie_actor (
    movie_id BIGINT NOT NULL,
    actor_id BIGINT NOT NULL,
    role_name VARCHAR(100),
    PRIMARY KEY (movie_id, actor_id),
    FOREIGN KEY (movie_id) REFERENCES movie(movie_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (actor_id) REFERENCES actor(actor_id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ==============================
-- Таблица отзывов и оценок (BIGINT)
-- ==============================
CREATE TABLE review (
    review_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    movie_id BIGINT NOT NULL,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    review_text TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user(user_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (movie_id) REFERENCES movie(movie_id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- Индекс для ускорения поиска отзывов по фильму
CREATE INDEX idx_review_movie ON review(movie_id);

-- ==============================
-- Триггер: автоматическое обновление среднего рейтинга фильма
-- ==============================
DELIMITER //

CREATE TRIGGER trg_update_avg_rating_after_insert
AFTER INSERT ON review
FOR EACH ROW
BEGIN
    UPDATE movie
    SET avg_rating = (
        SELECT ROUND(AVG(rating), 2)
        FROM review
        WHERE movie_id = NEW.movie_id
    )
    WHERE movie_id = NEW.movie_id;
END;
//

CREATE TRIGGER trg_update_avg_rating_after_update
AFTER UPDATE ON review
FOR EACH ROW
BEGIN
    UPDATE movie
    SET avg_rating = (
        SELECT ROUND(AVG(rating), 2)
        FROM review
        WHERE movie_id = NEW.movie_id
    )
    WHERE movie_id = NEW.movie_id;
END;
//

CREATE TRIGGER trg_update_avg_rating_after_delete
AFTER DELETE ON review
FOR EACH ROW
BEGIN
    UPDATE movie
    SET avg_rating = (
        SELECT IFNULL(ROUND(AVG(rating), 2), 0.00)
        FROM review
        WHERE movie_id = OLD.movie_id
    )
    WHERE movie_id = OLD.movie_id;
END;
//

DELIMITER ;

-- ==============================
-- Пример заполнения таблиц
-- ==============================
INSERT INTO genre (name) VALUES ('Драма'), ('Комедия'), ('Боевик'), ('Фантастика');

INSERT INTO director (full_name, country) VALUES
('Кристофер Нолан', 'Великобритания'),
('Квентин Тарантино', 'США');

INSERT INTO actor (full_name, country) VALUES
('Леонардо Ди Каприо', 'США'),
('Мэтт Дэймон', 'США');

INSERT INTO movie (title, country, release_year, duration, description, director_id)
VALUES ('Начало', 'США', 2010, 148, 'Фильм о снах и реальности', 1);

INSERT INTO movie_genre (movie_id, genre_id) VALUES (1, 1), (1, 4);
INSERT INTO movie_actor (movie_id, actor_id, role_name) VALUES (1, 1, 'Кобб');

INSERT INTO user (username, email, password_hash, role)
VALUES ('admin', 'admin@example.com', '$2a$10$hashed_password_here', 'ADMIN'),
       ('user1', 'user1@example.com', '$2a$10$hashed_password_here', 'USER');