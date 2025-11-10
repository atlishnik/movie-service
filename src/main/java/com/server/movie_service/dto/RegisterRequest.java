package com.server.movie_service.dto;

import lombok.Data;

@Data
public class RegisterRequest {
    private String login;
    private String email;
    private String password;
}
