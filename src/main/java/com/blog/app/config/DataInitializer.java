package com.blog.app.config;

import com.blog.app.entity.Comment;
import com.blog.app.entity.Post;
import com.blog.app.entity.User;
import com.blog.app.repository.CommentRepository;
import com.blog.app.repository.PostRepository;
import com.blog.app.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           PostRepository postRepository,
                           CommentRepository commentRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        // Create Admin User if not exists
        if (!userRepository.existsByUsername("admin")) {
            User admin = new User();
            admin.setName("Admin User");
            admin.setUsername("admin");
            admin.setEmail("admin@blogapp.com");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setRole("ROLE_ADMIN");
            userRepository.save(admin);
            
            // Seed sample posts for admin
            Post adminPost = new Post();
            adminPost.setTitle("Introduction to Spring Boot 3");
            adminPost.setDescription("A comprehensive guide to building REST APIs using Spring Boot 3.");
            adminPost.setContent("Spring Boot 3 makes it easy to create stand-alone, production-grade Spring-based Applications that you can run. Most Spring Boot applications need minimal Spring configuration.");
            adminPost.setUser(admin);
            postRepository.save(adminPost);

            Comment comment = new Comment();
            comment.setBody("Great article! Looking forward to learning more about Spring Security.");
            comment.setPost(adminPost);
            commentRepository.save(comment);
        }

        // Create Regular User if not exists
        if (!userRepository.existsByUsername("user")) {
            User user = new User();
            user.setName("John Doe");
            user.setUsername("user");
            user.setEmail("john.doe@blogapp.com");
            user.setPassword(passwordEncoder.encode("user123"));
            user.setRole("ROLE_USER");
            userRepository.save(user);

            // Seed sample posts for user
            Post userPost = new Post();
            userPost.setTitle("Getting Started with Java 17");
            userPost.setDescription("Learn the new features in Java 17 LTS release.");
            userPost.setContent("Java 17 is the latest Long Term Support release of the Java SE platform. It includes records, pattern matching, sealed classes, and other performance improvements.");
            userPost.setUser(user);
            postRepository.save(userPost);
        }
    }
}
