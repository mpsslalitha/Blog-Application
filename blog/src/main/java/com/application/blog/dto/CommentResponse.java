package com.application.blog.dto;

import java.time.Instant;

public class CommentResponse {
    private Long commentId;
    private String content;
    private Long postId;
    private Long authorId;
    private String authorName;
    private Instant createdAt;
    private Instant updatedAt;

    public CommentResponse(Long commentId, String content, Long postId, Long authorId, String authorName, Instant createdAt, Instant updatedAt) {
        this.commentId = commentId;
        this.content = content;
        this.postId = postId;
        this.authorId = authorId;
        this.authorName = authorName;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getCommentId() {
        return commentId;
    }

    public String getContent() {
        return content;
    }

    public Long getPostId() {
        return postId;
    }

    public Long getAuthorId() {
        return authorId;
    }

    public String getAuthorName() {
        return authorName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
