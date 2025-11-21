package com.server.movie_service.service.impl;

import com.server.movie_service.dto.UserDTO;
import com.server.movie_service.entity.User;
import com.server.movie_service.repository.UserRepository;
import com.server.movie_service.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@RequiredArgsConstructor
@Service
public class AdminServiceImpl implements AdminService {

    private final UserRepository userRepository;

    @Override
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Override
    public Optional<User> getUserById(Long id) {
        return userRepository.findById(id);
    }

    @Override
    public Optional<User> getUserByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    @Override
    public Optional<User> getUserByLoginOrEmail(String loginOrEmail) {
        return userRepository.findByLoginOrEmail(loginOrEmail);
    }

    @Override
    public Optional<User> updateUser(Long id, UserDTO userDTO) {
        return userRepository.findById(id)
                .map(user -> {
                    user.setLogin(userDTO.getLogin());
                    user.setEmail(userDTO.getEmail());
                    user.setRole(userDTO.getRole());
                    user.setAbout(userDTO.getAbout());
                    user.setBlocked(userDTO.isBlocked());
                    // Не обновляем аватар через админку для безопасности
                    return userRepository.save(user);
                });
    }

    @Override
    public Optional<User> toggleBlockUser(Long id, boolean blocked) {
        return userRepository.findById(id)
                .map(user -> {
                    user.setBlocked(blocked);
                    return userRepository.save(user);
                });
    }

    @Override
    public boolean deleteUser(Long id) {
        if (userRepository.existsById(id)) {
            userRepository.deleteById(id);
            return true;
        }
        return false;
    }
}