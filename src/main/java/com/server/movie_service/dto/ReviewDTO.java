package com.server.movie_service.dto;

import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewDTO {
    private Long reviewId;
    private Long userId;
    private Long movieId;
    private int rating;
    private String reviewText;
    private LocalDateTime createdAt;
}
