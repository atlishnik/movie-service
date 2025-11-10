package com.server.movie_service.dto;

import com.server.movie_service.entity.Role;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDTO {
    private Long id;
    private String login;
    private String email;
    private Role role;
    private String avatarUrl;
    private String about;
}
