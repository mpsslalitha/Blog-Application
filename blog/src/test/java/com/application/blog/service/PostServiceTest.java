
package com.application.blog.service;

import com.application.blog.dto.PostRequest;
import com.application.blog.dto.PostResponse;
import com.application.blog.exception.ForbiddenException;
import com.application.blog.exception.ResourceNotFoundException;
import com.application.blog.model.BlogPost;
import com.application.blog.model.Category;
import com.application.blog.model.PostStatus;
import com.application.blog.model.Tag;
import com.application.blog.model.User;
import com.application.blog.repository.CategoryRepository;
import com.application.blog.repository.PostRepository;
import com.application.blog.repository.TagRepository;
import com.application.blog.repository.UserRepository;
import com.application.blog.security.SecurityUtils;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PostServiceTest {

    @Mock
    private PostRepository postRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private TagRepository tagRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PostImageService postImageService;

    @Spy
    private HtmlContentSanitizer htmlContentSanitizer = new HtmlContentSanitizer();

    @InjectMocks
    private PostService postService;

    private User user;
    private Category category;
    private Tag tag;
    private BlogPost post;
    private MockedStatic<SecurityUtils> security;

    @BeforeEach
    void setUp() {
        security = mockStatic(SecurityUtils.class);
        security.when(SecurityUtils::getCurrentUserId).thenReturn(1L);

        user = new User();
        user.setUserId(1L);
        user.setName("Demo User");
        user.setEmail("demo@blogsphere.com");

        category = new Category();
        category.setCategoryId(1L);
        category.setName("Technology");
        category.setSlug("technology");

        tag = new Tag();
        tag.setTagId(1L);
        tag.setName("Spring Boot");
        tag.setSlug("spring-boot");

        post = new BlogPost();
        post.setPostId(1L);
        post.setTitle("Learning Spring Boot");
        post.setContent("Spring Boot tutorial content");
        post.setAuthor(user);
        post.setCategory(category);
        post.setTags(Set.of(tag));
        post.setStatus(PostStatus.DRAFT);
    }

    @AfterEach
    void tearDown() {
        security.close();
    }

    // 1. Get post by ID - existing post

    @Test
    void getPostById_WhenPostExists_ReturnsPost() {

        when(postRepository.findById(1L))
                .thenReturn(Optional.of(post));

        Optional<PostResponse> result =
                postService.getPostById(1L);

        assertTrue(result.isPresent());
        assertEquals("Learning Spring Boot",
                result.get().getTitle());

        verify(postRepository).findById(1L);
    }

    // 2. Get post by ID - post does not exist

    @Test
    void getPostById_WhenPostDoesNotExist_ReturnsEmpty() {

        when(postRepository.findById(99L))
                .thenReturn(Optional.empty());

        Optional<PostResponse> result =
                postService.getPostById(99L);

        assertTrue(result.isEmpty());

        verify(postRepository).findById(99L);
    }

    // 3. Create post successfully

    @Test
    void createPost_WithValidRequest_CreatesDraftPost() {

        PostRequest request = new PostRequest();
        request.setTitle("  New Spring Boot Post  ");
        request.setContent("Post content");
        request.setCategoryId(1L);
        request.setTagIds(Set.of(1L));

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        when(categoryRepository.findById(1L))
                .thenReturn(Optional.of(category));

        when(tagRepository.findById(1L))
                .thenReturn(Optional.of(tag));

        when(postRepository.save(any(BlogPost.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        PostResponse result =
                postService.createPost(request);

        assertNotNull(result);
        assertEquals("New Spring Boot Post", result.getTitle());
        assertEquals(PostStatus.DRAFT, result.getStatus());

        verify(postRepository).save(any(BlogPost.class));
    }

    // 4. Create post - user does not exist

    @Test
    void createPost_WhenUserDoesNotExist_ThrowsException() {

        PostRequest request = new PostRequest();
        request.setTitle("Test Post");
        request.setContent("Test content");

        security.when(SecurityUtils::getCurrentUserId).thenReturn(99L);

        when(userRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> postService.createPost(request)
        );

        verify(postRepository, never()).save(any());
    }

    // 5. Create post - category does not exist

    @Test
    void createPost_WhenCategoryDoesNotExist_ThrowsException() {

        PostRequest request = new PostRequest();
        request.setTitle("Test Post");
        request.setContent("Test content");
        request.setCategoryId(99L);

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        when(categoryRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> postService.createPost(request)
        );

        verify(postRepository, never()).save(any());
    }

    // 6. Update post successfully

    @Test
    void updatePost_WhenAuthorOwnsPost_UpdatesPost() {

        PostRequest request = new PostRequest();
        request.setTitle("Updated Title");
        request.setContent("Updated content");
        request.setCategoryId(1L);
        request.setTagIds(Set.of(1L));

        when(postRepository.findById(1L))
                .thenReturn(Optional.of(post));

        when(categoryRepository.findById(1L))
                .thenReturn(Optional.of(category));

        when(tagRepository.findById(1L))
                .thenReturn(Optional.of(tag));

        when(postRepository.save(any(BlogPost.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Optional<PostResponse> result =
                postService.updatePost(1L, request);

        assertTrue(result.isPresent());
        assertEquals("Updated Title", result.get().getTitle());

        verify(postRepository).save(post);
    }

    // 7. Update post - another user tries to modify it

    @Test
    void updatePost_WhenAnotherUserUpdates_ThrowsForbiddenException() {

        PostRequest request = new PostRequest();
        request.setTitle("Hacked Title");
        request.setContent("Hacked content");

        security.when(SecurityUtils::getCurrentUserId).thenReturn(2L);

        when(postRepository.findById(1L))
                .thenReturn(Optional.of(post));

        assertThrows(
                ForbiddenException.class,
                () -> postService.updatePost(1L, request)
        );

        verify(postRepository, never()).save(any());
    }

    // 8. Delete post successfully

    @Test
    void deletePost_WhenAuthorOwnsPost_DeletesPost() {

        when(postRepository.findById(1L))
                .thenReturn(Optional.of(post));

        boolean result = postService.deletePost(1L);

        assertTrue(result);

        verify(postRepository).delete(post);
    }

    // 9. Delete post - another user tries to delete it

    @Test
    void deletePost_WhenAnotherUserDeletes_ThrowsForbiddenException() {
        security.when(SecurityUtils::getCurrentUserId).thenReturn(2L);

        when(postRepository.findById(1L))
                .thenReturn(Optional.of(post));

        assertThrows(
                ForbiddenException.class,
                () -> postService.deletePost(1L)
        );

        verify(postRepository, never()).delete(any(BlogPost.class));
    }

    // 10. Publish post successfully

    @Test
    void publishPost_WhenAuthorOwnsPost_PublishesPost() {

        when(postRepository.findById(1L))
                .thenReturn(Optional.of(post));

        when(postRepository.save(any(BlogPost.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Optional<PostResponse> result =
                postService.publishPost(1L);

        assertTrue(result.isPresent());
        assertEquals(PostStatus.PUBLISHED, result.get().getStatus());

        assertNotNull(post.getPublishedAt());

        verify(postRepository).save(post);
    }

    // 11. Publish post - another user tries to publish it

    @Test
    void publishPost_WhenAnotherUserPublishes_ThrowsForbiddenException() {
        security.when(SecurityUtils::getCurrentUserId).thenReturn(2L);

        when(postRepository.findById(1L))
                .thenReturn(Optional.of(post));

        assertThrows(
                ForbiddenException.class,
                () -> postService.publishPost(1L)
        );

        verify(postRepository, never()).save(any());
    }

    // 12. Unpublish post successfully

    @Test
    void unpublishPost_WhenAuthorOwnsPost_UnpublishesPost() {

        post.setStatus(PostStatus.PUBLISHED);
        post.setPublishedAt(Instant.now());

        when(postRepository.findById(1L))
                .thenReturn(Optional.of(post));

        when(postRepository.save(any(BlogPost.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Optional<PostResponse> result =
                postService.unpublishPost(1L);

        assertTrue(result.isPresent());
        assertEquals(PostStatus.DRAFT, result.get().getStatus());
        assertNull(post.getPublishedAt());

        verify(postRepository).save(post);
    }

    // 13. Search published posts

    @Test
    void searchPublishedPosts_ReturnsMatchingPosts() {

        post.setStatus(PostStatus.PUBLISHED);

        when(postRepository
                .findByTitleContainingIgnoreCaseAndStatusOrderByPublishedAtDesc(
                        "Spring", PostStatus.PUBLISHED
                ))
                .thenReturn(List.of(post));

        List<PostResponse> result =
                postService.searchPublishedPosts("Spring");

        assertEquals(1, result.size());
        assertEquals("Learning Spring Boot", result.get(0).getTitle());
    }

    // 14. Get published posts with pagination

    @Test
    void getPublishedPosts_ReturnsPaginatedPosts() {

        post.setStatus(PostStatus.PUBLISHED);

        Page<BlogPost> postPage =
                new PageImpl<>(List.of(post));

        when(postRepository.findByStatus(
                eq(PostStatus.PUBLISHED),
                any()
        )).thenReturn(postPage);

        Page<PostResponse> result =
                postService.getPublishedPosts(0, 5,"publishedAt", "ASC");

        assertEquals(1, result.getTotalElements());
        assertEquals("Learning Spring Boot",
                result.getContent().get(0).getTitle());
    }
}
