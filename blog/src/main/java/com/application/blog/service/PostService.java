package com.application.blog.service;

import com.application.blog.dto.PostImageResponse;
import com.application.blog.dto.PostRequest;
import com.application.blog.dto.PostResponse;
import com.application.blog.dto.TagResponse;
import com.application.blog.exception.ForbiddenException;
import com.application.blog.exception.ResourceNotFoundException;
import com.application.blog.model.*;
import com.application.blog.repository.CategoryRepository;
import com.application.blog.repository.PostRepository;
import com.application.blog.repository.TagRepository;
import com.application.blog.repository.UserRepository;
import com.application.blog.security.SecurityUtils;
import com.application.blog.specification.PostSpecification;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.io.Serializable;
import java.util.*;

@Service
public class PostService implements Serializable {
    private static final long serialVersionUID = 1L;
    private final PostRepository postRepository;
    private final CategoryRepository categoryRepository;
    private final TagRepository tagRepository;
    private final UserRepository userRepository;
    private final PostImageService postImageService;
    private final HtmlContentSanitizer htmlContentSanitizer;
    public PostService(PostRepository postRepository, CategoryRepository categoryRepository, TagRepository tagRepository, UserRepository userRepository, PostImageService postImageService, HtmlContentSanitizer htmlContentSanitizer) {
        this.postRepository = postRepository;
        this.categoryRepository = categoryRepository;
        this.tagRepository = tagRepository;
        this.userRepository = userRepository;
        this.postImageService = postImageService;
        this.htmlContentSanitizer = htmlContentSanitizer;
    }
    public Page<PostResponse> getAllPosts(int page, int size, String sortBy, String direction) {
        return getPublishedPosts(page, size, sortBy, direction);
    }
    public Optional<PostResponse> getPostById(long postId){
        return postRepository.findById(postId).flatMap(post -> {
            if (post.getStatus() == PostStatus.PUBLISHED) {
                return Optional.of(toResponse(post));
            }
            try {
                Long currentUserId = SecurityUtils.getCurrentUserId();
                if (post.getAuthor().getUserId().equals(currentUserId)) {
                    return Optional.of(toResponse(post));
                }
            } catch (IllegalStateException ignored) {
            }
            return Optional.empty();
        });
    }
    public Page<PostResponse> getPublishedPosts(int page, int size, String sortBy, String direction){
        Set<String> allowedSortFields = Set.of("publishedAt", "createdAt", "title");
        if (!allowedSortFields.contains(sortBy)) {
            throw new IllegalArgumentException("Invalid sort field");
        }
        if (!direction.equalsIgnoreCase("ASC") && !direction.equalsIgnoreCase("DESC")) {
            throw new IllegalArgumentException("Invalid sort direction");
        }
        Sort.Direction sortDirection = Sort.Direction.fromString(direction);
        Pageable pageable = PageRequest.of(page, size, Sort.by(sortDirection, sortBy));
        return mapPage(postRepository.findByStatus(PostStatus.PUBLISHED, pageable));
    }
    public List<PostResponse> getMyPosts(){
        Long currentUserId = SecurityUtils.getCurrentUserId();
        return mapPosts(postRepository.findByAuthor_UserIdOrderByCreatedAtDesc(currentUserId));
    }
    public List<PostResponse> searchPublishedPosts(String title){
        return mapPosts(postRepository.findByTitleContainingIgnoreCaseAndStatusOrderByPublishedAtDesc(title, PostStatus.PUBLISHED));
    }
    public List<PostResponse> getPostsByCategory(Long categoryId){
        return mapPosts(postRepository.findByCategory_CategoryIdAndStatusOrderByPublishedAtDesc(categoryId, PostStatus.PUBLISHED));
    }

    public PostResponse createPost(PostRequest postRequest){
        Long currentUserId = SecurityUtils.getCurrentUserId();
        User author =  userRepository.findById(currentUserId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Category category = null;
        if(postRequest.getCategoryId() != null){
            category = categoryRepository.findById(postRequest.getCategoryId()).orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        }
        Set<Tag> tags = new HashSet<>();
        if(postRequest.getTagIds() != null){
            for(Long tagId: postRequest.getTagIds()){
                Tag tag = tagRepository.findById(tagId).orElseThrow(() -> new ResourceNotFoundException("Tag not found"));
                tags.add(tag);
            }
        }
        BlogPost post = new BlogPost();
        post.setTitle(postRequest.getTitle().trim());
        post.setContent(sanitizeContent(postRequest.getContent()));
        post.setAuthor(author);
        post.setCategory(category);
        post.setTags(tags);
        post.setStatus(PostStatus.DRAFT);
        BlogPost savedPost = postRepository.save(post);
        return toResponse(savedPost);
    }
    public Optional<PostResponse> updatePost(Long id, PostRequest request){
        Long currentUserId = SecurityUtils.getCurrentUserId();
        return postRepository.findById(id)
                .map(existingPost -> {
                    if(!existingPost.getAuthor().getUserId().equals(currentUserId)){
                        throw new ForbiddenException("You are not allowed to modify this post");
                    }
                    existingPost.setTitle(request.getTitle().trim());
                    String content = sanitizeContent(request.getContent());
                    existingPost.setContent(content);
                    if(request.getCategoryId() != null){
                        Category category = categoryRepository.findById(request.getCategoryId()).orElseThrow(() -> new ResourceNotFoundException("Category not found"));
                        existingPost.setCategory(category);
                    }else{
                        existingPost.setCategory(null);
                    }
                    Set<Tag> tags = new HashSet<>();
                    if(request.getTagIds() != null){
                        for(Long tagId: request.getTagIds()){
                            Tag tag = tagRepository.findById(tagId).orElseThrow(() -> new ResourceNotFoundException("Tag not found"));
                            tags.add(tag);
                        }
                    }
                    existingPost.setTags(tags);
                    BlogPost updatedPost = postRepository.save(existingPost);
                    postImageService.reconcileWithContent(updatedPost.getPostId(), updatedPost.getContent());
                    return toResponse(updatedPost);
                });
    }
    public boolean deletePost(Long postId) {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        return postRepository.findById(postId)
                .map(post -> {
                    if (!post.getAuthor().getUserId().equals(currentUserId)) {
                        throw new ForbiddenException("You are not allowed to delete this post");
                    }
                    postImageService.deleteStoredFiles(post.getPostId());
                    postRepository.delete(post);
                    return true;
                })
                .orElse(false);
    }
   public Optional<PostResponse> publishPost(Long postId) {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        return postRepository.findById(postId)
                .map(post -> {
                    if (!post.getAuthor().getUserId().equals(currentUserId)) {
                        throw new ForbiddenException("You are not allowed to publish this post");
                    }
                    post.setStatus(PostStatus.PUBLISHED);
                    post.setPublishedAt(java.time.Instant.now());
                    return toResponse(postRepository.save(post));
                });
    }
    public Optional<PostResponse> unpublishPost(Long postId) {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        return postRepository.findById(postId)
                .map(post -> {
                    if (!post.getAuthor().getUserId().equals(currentUserId)) {
                        throw new ForbiddenException("You are not allowed to modify this post");
                    }
                    post.setStatus(PostStatus.DRAFT);
                    post.setPublishedAt(null);
                    return toResponse(postRepository.save(post));
                });
    }
    public List<PostResponse> getPostsByTag(Long tagId) {
        return mapPosts(postRepository.findByTags_TagIdAndStatusOrderByPublishedAtDesc(tagId, PostStatus.PUBLISHED));
    }
    private String sanitizeContent(String content) {
        String sanitized = htmlContentSanitizer.sanitize(content);
        if (htmlContentSanitizer.isEffectivelyEmpty(sanitized)) {
            throw new IllegalArgumentException("Content is required");
        }
        return sanitized;
    }
    private List<PostResponse> mapPosts(List<BlogPost> posts) {
        Map<Long, List<PostImage>> images = imagesFor(posts);
        return posts.stream()
                .map(post -> toResponse(post, images.getOrDefault(post.getPostId(), List.of())))
                .toList();
    }
    private Page<PostResponse> mapPage(Page<BlogPost> page) {
        Map<Long, List<PostImage>> images = imagesFor(page.getContent());
        return page.map(post -> toResponse(post, images.getOrDefault(post.getPostId(), List.of())));
    }
    private Map<Long, List<PostImage>> imagesFor(List<BlogPost> posts) {
        List<Long> postIds = posts.stream()
                .map(BlogPost::getPostId)
                .filter(Objects::nonNull)
                .toList();
        Map<Long, List<PostImage>> images = postImageService.findByPostIds(postIds);
        return images == null ? Map.of() : images;
    }
    private PostResponse toResponse(BlogPost post) {
        List<PostImage> images = post.getPostId() == null ? List.of() : postImageService.findByPostId(post.getPostId());
        return toResponse(post, images == null ? List.of() : images);
    }
    private PostResponse toResponse(BlogPost post, List<PostImage> postImages) {
        List<TagResponse> tags = post.getTags() == null
                ? List.of()
                : post.getTags()
                .stream()
                .map(tag -> new TagResponse(tag.getTagId(), tag.getName(), tag.getSlug()))
                .toList();
        Long categoryId = null;
        String categoryName = null;
        if (post.getCategory() != null) {
            categoryId = post.getCategory().getCategoryId();
            categoryName = post.getCategory().getName();
        }
        List<PostImage> safeImages = postImages == null ? List.of() : postImages;
        List<PostImageResponse> images = safeImages.stream()
                .sorted(Comparator.comparing(
                        PostImage::getDisplayOrder,
                        Comparator.nullsLast(Comparator.naturalOrder())
                ))
                .map(postImageService::toResponse)
                .toList();
        PostImageResponse coverImage = images.stream()
                .filter(PostImageResponse::coverImage)
                .findFirst()
                .orElse(null);
        return new PostResponse(
                post.getPostId(),
                post.getTitle(),
                post.getContent(),
                post.getStatus(),
                post.getAuthor().getUserId(),
                post.getAuthor().getName(),
                categoryId,
                categoryName,
                tags,
                post.getCreatedAt(),
                post.getUpdatedAt(),
                post.getPublishedAt(),
                images,
                coverImage,
                htmlContentSanitizer.excerpt(post.getContent(), 180)
        );
    }

    public Page<PostResponse> filterPosts(String title, Long categoryId, Long tagId, int page, int size, String sortBy, String direction) {
        Set<String> allowedSortFields = Set.of("publishedAt", "createdAt", "title");
        if (!allowedSortFields.contains(sortBy)) {
            throw new IllegalArgumentException("Invalid sort field");
        }
        if (!direction.equalsIgnoreCase("ASC") && !direction.equalsIgnoreCase("DESC")) {
            throw new IllegalArgumentException("Invalid sort direction");
        }
        if (page < 0 || size < 1 || size > 50) {
            throw new IllegalArgumentException("Invalid pagination values");
        }
        Sort.Direction sortDirection = Sort.Direction.fromString(direction);
        Pageable pageable = PageRequest.of(page,size,Sort.by(sortDirection, sortBy));
        Specification<BlogPost> specification =
                Specification.where(PostSpecification.hasStatus(PostStatus.PUBLISHED))
                        .and(PostSpecification.titleContains(title))
                        .and(PostSpecification.hasCategory(categoryId))
                        .and(PostSpecification.hasTag(tagId));
        return mapPage(postRepository.findAll(specification, pageable));
    }
}
