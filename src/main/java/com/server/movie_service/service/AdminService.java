package com.server.movie_service.service;

import com.server.movie_service.dto.UserDTO;
import com.server.movie_service.entity.User;

import java.util.List;
import java.util.Optional;

public interface AdminService {
    List<User> getAllUsers();
    Optional<User> getUserById(Long id);
    Optional<User> getUserByEmail(String email);
    Optional<User> getUserByLoginOrEmail(String loginOrEmail);
    Optional<User> updateUser(Long id, UserDTO userDTO);
    Optional<User> toggleBlockUser(Long id, boolean blocked);
    boolean deleteUser(Long id);
}