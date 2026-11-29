package com.application.blog.repository;

import com.application.blog.model.Comment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByPost_PostIdOrderByCreatedAtDesc(Long postId);
    List<Comment> findByAuthor_UserIdOrderByCreatedAtDesc(Long authorId);
}
