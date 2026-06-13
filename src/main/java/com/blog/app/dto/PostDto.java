package com.blog.app.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PostDto {

    private Long id;

    @NotEmpty(message = "Title should not be empty")
    @Size(min = 2, message = "Title should have at least 2 characters")
    private String title;

    @NotEmpty(message = "Description should not be empty")
    @Size(min = 10, message = "Description should have at least 10 characters")
    private String description;

    @NotEmpty(message = "Content should not be empty")
    private String content;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private String authorName; // User's name

    private List<CommentDto> comments;
}
