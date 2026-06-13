package com.blog.app.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CommentDto {

    private Long id;

    @NotEmpty(message = "Comment body should not be empty")
    @Size(min = 2, message = "Comment body must be at least 2 characters")
    private String body;

    private LocalDateTime createdAt;
}
