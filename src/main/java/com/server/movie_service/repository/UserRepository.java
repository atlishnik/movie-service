package com.server.movie_service.repository;

import com.server.movie_service.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    boolean existsByEmail(String email);
    boolean existsByLogin(String login);
    Optional<User> findByEmail(String email);
    Optional<User> findByLogin(String login);
    Optional<User> findByLoginOrEmail(String login, String email);

    // Новый метод для поиска по логину или email
    default Optional<User> findByLoginOrEmail(String loginOrEmail) {
        return findByLogin(loginOrEmail)
                .or(() -> findByEmail(loginOrEmail));
    }
}