package com.application.blog.dto;

import com.application.blog.model.PostStatus;

import java.io.Serializable;
import java.time.Instant;
import java.util.List;

public class PostResponse implements Serializable {
    private static final long serialVersionUID = 1L;
    private Long id;
    private String title;
    private String content;
    private PostStatus status;

    private Long authorId;
    private String authorName;

    private Long categoryId;
    private String categoryName;

    private List<TagResponse> tags;

    private Instant createdAt;
    private Instant updatedAt;
    private Instant publishedAt;
    private List<PostImageResponse> images;
    private PostImageResponse coverImage;
    private String excerpt;

    public PostResponse(Long id, String title, String content, PostStatus status, Long authorId, String authorName, Long categoryId, String categoryName, List<TagResponse> tags, Instant createdAt, Instant updatedAt, Instant publishedAt,  List<PostImageResponse> images, PostImageResponse coverImage, String excerpt) {
        this.id = id;
        this.title = title;
        this.content = content;
        this.status = status;
        this.authorId = authorId;
        this.authorName = authorName;
        this.categoryId = categoryId;
        this.categoryName = categoryName;
        this.tags = tags;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.publishedAt = publishedAt;
        this.images = images;
        this.coverImage = coverImage;
        this.excerpt = excerpt;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    public PostStatus getStatus() {
        return status;
    }

    public Long getAuthorId() {
        return authorId;
    }

    public String getAuthorName() {
        return authorName;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public List<TagResponse> getTags() {
        return tags;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Instant getPublishedAt() {
        return publishedAt;
    }
    public List<PostImageResponse> getImages() {
        return images;
    }
    public PostImageResponse getCoverImage() {
        return coverImage;
    }

    public String getExcerpt() {
        return excerpt;
    }
}
