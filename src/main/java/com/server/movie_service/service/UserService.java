package com.server.movie_service.service;

import com.server.movie_service.dto.IconDTO;
import com.server.movie_service.entity.User;
import java.util.List;
import java.util.Optional;

public interface UserService {
    Optional<User> getUserById(Long id);
    Optional<User> getUserByEmail(String email);
    User saveUser(User user);
    void deleteUser(Long id);

    Optional<User> getUserByLoginOrEmail(String username);

    IconDTO getUserIcon(String email);
}