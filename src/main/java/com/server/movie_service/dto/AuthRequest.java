package com.server.movie_service.dto;

import lombok.Data;

@Data
public class AuthRequest {
    private String loginOrEmail;
    private String password;
}
