package com.server.movie_service.service;

import com.server.movie_service.dto.AuthRequest;
import com.server.movie_service.dto.RegisterRequest;
import com.server.movie_service.dto.AuthResponse;
import com.server.movie_service.dto.UserDTO;

public interface AuthService {
    AuthResponse register(RegisterRequest registerRequest);
    AuthResponse login(AuthRequest authRequest); // Измените возвращаемый тип!
    String logout();
}