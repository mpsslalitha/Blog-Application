package com.application.blog.model;

import com.application.blog.model.BlogPost;
import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;

import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "post_images")
public class PostImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long imageId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "post_id", nullable = false)
    private BlogPost post;

    @Column(nullable = false)
    private String fileName;

    @Column(nullable = false, unique = true)
    private String storedFileName;

    @Column(nullable = false)
    private String imageUrl;

    @Column(nullable = false)
    private String contentType;

    @Column(nullable = false)
    private Long fileSize;


    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "display_order")
    private Integer displayOrder = 0;

    @Column(name = "is_cover_image")
    private Boolean coverImage = false;


    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
    }

    public PostImage() {}
    public PostImage(BlogPost post, String fileName, String storedFileName, String imageUrl, String contentType, Long fileSize, Integer displayOrder, boolean coverImage) {
        this.post = post;
        this.fileName = fileName;
        this.storedFileName = storedFileName;
        this.imageUrl = imageUrl;
        this.contentType = contentType;
        this.fileSize = fileSize;
        this.displayOrder = displayOrder;
        this.coverImage = coverImage;
    }

    public BlogPost getPost() {
        return post;
    }

    public void setPost(BlogPost post) {
        this.post = post;
    }

    public String getFileName() {
        return fileName;
    }

    public void setFileName(String fileName) {
        this.fileName = fileName;
    }

    public String getStoredFileName() {
        return storedFileName;
    }

    public void setStoredFileName(String storedFileName) {
        this.storedFileName = storedFileName;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getContentType() {
        return contentType;
    }

    public void setContentType(String contentType) {
        this.contentType = contentType;
    }

    public Long getFileSize() {
        return fileSize;
    }

    public void setFileSize(Long fileSize) {
        this.fileSize = fileSize;
    }
    public Instant getCreatedAt() {
        return createdAt;
    }
    public Long getImageId() {
        return imageId;
    }

    public void setImageId(Long imageId) {
        this.imageId = imageId;
    }

    public Integer getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(Integer displayOrder) {
        this.displayOrder = displayOrder;
    }

    public boolean isCoverImage() {
        return Boolean.TRUE.equals(coverImage);
    }

    public void setCoverImage(boolean coverImage) {
        this.coverImage = coverImage;
    }
}