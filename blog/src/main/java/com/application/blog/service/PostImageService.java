package com.application.blog.service;

import com.application.blog.dto.PostImageResponse;
import com.application.blog.exception.ForbiddenException;
import com.application.blog.exception.ResourceNotFoundException;
import com.application.blog.model.BlogPost;
import com.application.blog.model.PostImage;
import com.application.blog.model.PostStatus;
import com.application.blog.repository.PostImageRepository;
import com.application.blog.repository.PostRepository;
import com.application.blog.security.SecurityUtils;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class PostImageService {
    private static final Pattern IMAGE_ID = Pattern.compile("data-image-id=\"(\\d+)\"");
    private static final Pattern STORED_FILE = Pattern.compile("/uploads/posts/?([A-Za-z0-9._-]+)");

    private final PostRepository postRepository;
    private final PostImageRepository postImageRepository;
    private final FileStorageService fileStorageService;

    public PostImageService(PostRepository postRepository, PostImageRepository postImageRepository, FileStorageService fileStorageService) {
        this.postRepository = postRepository;
        this.postImageRepository = postImageRepository;
        this.fileStorageService = fileStorageService;
    }

    public PostImageResponse uploadImage(Long postId, MultipartFile file) {
        BlogPost post = requireOwnedPost(postId);
        String storedFileName = fileStorageService.storeFile(file);
        String imageUrl = "/uploads/posts/" + storedFileName;

        int nextOrder = postImageRepository.findByPost_PostIdOrderByDisplayOrderAscCreatedAtAsc(postId)
                .stream()
                .map(image -> image.getDisplayOrder() == null ? 0 : image.getDisplayOrder())
                .max(Integer::compareTo)
                .orElse(-1) + 1;

        PostImage image = new PostImage();
        image.setPost(post);
        image.setFileName(file.getOriginalFilename());
        image.setStoredFileName(storedFileName);
        image.setFileSize(file.getSize());
        image.setImageUrl(imageUrl);
        image.setContentType(file.getContentType());
        image.setDisplayOrder(nextOrder);
        image.setCoverImage(false);

        return toResponse(postImageRepository.save(image));
    }

    public List<PostImageResponse> getImagesByPost(Long postId) {
        BlogPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post not found"));
        if (post.getStatus() != PostStatus.PUBLISHED && !isOwner(post)) {
            throw new ResourceNotFoundException("Post not found");
        }
        return findByPostId(postId).stream().map(this::toResponse).toList();
    }

    public List<PostImage> findByPostId(Long postId) {
        if (postId == null) {
            return List.of();
        }
        return postImageRepository.findByPost_PostIdOrderByDisplayOrderAscCreatedAtAsc(postId);
    }

    public Map<Long, List<PostImage>> findByPostIds(Collection<Long> postIds) {
        if (postIds == null || postIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, List<PostImage>> grouped = new LinkedHashMap<>();
        for (Object[] row : postImageRepository.findRowsByPostIds(postIds)) {
            Long postId = (Long) row[0];
            PostImage image = (PostImage) row[1];
            grouped.computeIfAbsent(postId, id -> new ArrayList<>()).add(image);
        }
        return grouped;
    }

    @Transactional
    public void deleteImage(Long postId, Long imageId) {
        requireOwnedPost(postId);
        PostImage image = postImageRepository.findByImageIdAndPost_PostId(imageId, postId)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found"));
        deleteStoredFile(image);
        postImageRepository.delete(image);
    }

    @Transactional
    public PostImageResponse setCoverImage(Long postId, Long imageId) {
        requireOwnedPost(postId);
        PostImage image = postImageRepository.findByImageIdAndPost_PostId(imageId, postId)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found"));
        postImageRepository.findFirstByPost_PostIdAndCoverImageTrue(postId).ifPresent(current -> {
            if (!current.getImageId().equals(imageId)) {
                current.setCoverImage(false);
                postImageRepository.save(current);
            }
        });
        image.setCoverImage(true);
        return toResponse(postImageRepository.save(image));
    }

    @Transactional
    public void clearCoverImage(Long postId) {
        requireOwnedPost(postId);
        postImageRepository.findFirstByPost_PostIdAndCoverImageTrue(postId).ifPresent(current -> {
            current.setCoverImage(false);
            postImageRepository.save(current);
        });
    }

    @Transactional
    public List<PostImageResponse> updateDisplayOrder(Long postId, List<Long> imageIds) {
        requireOwnedPost(postId);
        List<PostImage> images = findByPostId(postId);
        if (imageIds == null || imageIds.size() != images.size()) {
            throw new IllegalArgumentException("Image order must include every image for the post exactly once");
        }
        if (imageIds.size() != new HashSet<>(imageIds).size()) {
            throw new IllegalArgumentException("Image order must include every image for the post exactly once");
        }
        Map<Long, PostImage> byId = new LinkedHashMap<>();
        for (PostImage image : images) {
            byId.put(image.getImageId(), image);
        }
        if (!byId.keySet().equals(new HashSet<>(imageIds))) {
            throw new IllegalArgumentException("Image order must include every image for the post exactly once");
        }
        for (int index = 0; index < imageIds.size(); index++) {
            PostImage image = byId.get(imageIds.get(index));
            image.setDisplayOrder(index);
            postImageRepository.save(image);
        }
        return findByPostId(postId).stream().map(this::toResponse).toList();
    }

    /**
     * After a post is saved, drop images that are no longer in the article.
     * The current cover image is kept even when it is not inserted inline.
     */
    @Transactional
    public void reconcileWithContent(Long postId, String content) {
        String safeContent = content == null ? "" : content;
        List<PostImage> images = findByPostId(postId);
        Set<Long> referencedIds = new HashSet<>();
        Matcher idMatcher = IMAGE_ID.matcher(safeContent);
        while (idMatcher.find()) {
            referencedIds.add(Long.parseLong(idMatcher.group(1)));
        }
        Set<String> referencedFiles = new HashSet<>();
        Matcher fileMatcher = STORED_FILE.matcher(safeContent);
        while (fileMatcher.find()) {
            referencedFiles.add(fileMatcher.group(1));
        }

        Map<Long, Integer> order = new LinkedHashMap<>();
        Matcher orderMatcher = IMAGE_ID.matcher(safeContent);
        int index = 0;
        while (orderMatcher.find()) {
            order.putIfAbsent(Long.parseLong(orderMatcher.group(1)), index++);
        }

        for (PostImage image : images) {
            boolean referenced = referencedIds.contains(image.getImageId())
                    || referencedFiles.contains(image.getStoredFileName());
            if (!referenced && !image.isCoverImage()) {
                deleteStoredFile(image);
                postImageRepository.delete(image);
                continue;
            }
            Integer position = order.get(image.getImageId());
            image.setDisplayOrder(position == null ? index++ : position);
            postImageRepository.save(image);
        }
    }

    @Transactional
    public void deleteStoredFiles(Long postId) {
        for (PostImage image : findByPostId(postId)) {
            deleteStoredFile(image);
        }
    }

    public PostImageResponse toResponse(PostImage image) {
        return new PostImageResponse(
                image.getImageId(),
                image.getFileName(),
                image.getImageUrl(),
                image.getContentType(),
                image.getFileSize(),
                image.getDisplayOrder() == null ? 0 : image.getDisplayOrder(),
                image.isCoverImage()
        );
    }

    private BlogPost requireOwnedPost(Long postId) {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        BlogPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post not found"));
        if (!post.getAuthor().getUserId().equals(currentUserId)) {
            throw new ForbiddenException("You can only change images on your own posts");
        }
        return post;
    }

    private boolean isOwner(BlogPost post) {
        try {
            return post.getAuthor().getUserId().equals(SecurityUtils.getCurrentUserId());
        } catch (IllegalStateException ex) {
            return false;
        }
    }

    private void deleteStoredFile(PostImage image) {
        if (image.getStoredFileName() == null || image.getStoredFileName().isBlank()) {
            return;
        }
        fileStorageService.deleteFile(image.getStoredFileName());
    }
}
