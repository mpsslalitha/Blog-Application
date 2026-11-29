package com.application.blog.service;

import com.application.blog.dto.PostImageResponse;
import com.application.blog.exception.ForbiddenException;
import com.application.blog.exception.ResourceNotFoundException;
import com.application.blog.model.BlogPost;
import com.application.blog.model.PostImage;
import com.application.blog.model.PostStatus;
import com.application.blog.model.User;
import com.application.blog.repository.PostImageRepository;
import com.application.blog.repository.PostRepository;
import com.application.blog.security.SecurityUtils;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PostImageServiceTest {
    @Mock
    private PostRepository postRepository;
    @Mock
    private PostImageRepository postImageRepository;

    private PostImageService postImageService;
    private FileStorageService fileStorageService;
    private MockedStatic<SecurityUtils> security;
    private BlogPost post;
    private User author;

    @BeforeEach
    void setUp(@TempDir Path tempDir) {
        fileStorageService = new FileStorageService();
        ReflectionTestUtils.setField(fileStorageService, "uploadDir", tempDir.toString());
        ReflectionTestUtils.setField(fileStorageService, "maxFileSize", 32L);
        postImageService = new PostImageService(postRepository, postImageRepository, fileStorageService);

        author = new User();
        author.setUserId(1L);
        post = new BlogPost();
        post.setPostId(7L);
        post.setAuthor(author);
        post.setStatus(PostStatus.DRAFT);

        security = mockStatic(SecurityUtils.class);
        security.when(SecurityUtils::getCurrentUserId).thenReturn(1L);
    }

    @AfterEach
    void tearDown() {
        security.close();
    }

    @Test
    void uploadImage_StoresMetadataForAValidFile() {
        MockMultipartFile file = new MockMultipartFile("file", "cover.png", "image/png", new byte[] {1, 2, 3});
        when(postRepository.findById(7L)).thenReturn(Optional.of(post));
        when(postImageRepository.findByPost_PostIdOrderByDisplayOrderAscCreatedAtAsc(7L)).thenReturn(List.of());
        when(postImageRepository.save(any(PostImage.class))).thenAnswer(invocation -> {
            PostImage image = invocation.getArgument(0);
            image.setImageId(11L);
            return image;
        });

        PostImageResponse response = postImageService.uploadImage(7L, file);

        assertEquals(11L, response.imageId());
        assertEquals(0, response.displayOrder());
        assertFalse(response.coverImage());
        assertTrue(response.imageUrl().startsWith("/uploads/posts/"));
        assertTrue(response.imageUrl().endsWith(".png"));
    }

    @Test
    void uploadImage_RejectsEmptyInvalidAndOversizedFiles() {
        when(postRepository.findById(7L)).thenReturn(Optional.of(post));

        MockMultipartFile empty = new MockMultipartFile("file", "empty.png", "image/png", new byte[0]);
        MockMultipartFile gif = new MockMultipartFile("file", "anim.gif", "image/gif", new byte[] {1});
        MockMultipartFile huge = new MockMultipartFile("file", "huge.png", "image/png", new byte[33]);

        assertThrows(IllegalStateException.class, () -> postImageService.uploadImage(7L, empty));
        assertThrows(IllegalArgumentException.class, () -> postImageService.uploadImage(7L, gif));
        assertThrows(IllegalStateException.class, () -> postImageService.uploadImage(7L, huge));
        verify(postImageRepository, never()).save(any());
    }

    @Test
    void getImagesByPost_HidesDraftImagesFromOtherUsers() {
        when(postRepository.findById(7L)).thenReturn(Optional.of(post));
        security.when(SecurityUtils::getCurrentUserId).thenReturn(2L);

        assertThrows(ResourceNotFoundException.class, () -> postImageService.getImagesByPost(7L));
    }

    @Test
    void getImagesByPost_ReturnsOrderedImagesForTheOwner() {
        post.setStatus(PostStatus.PUBLISHED);
        PostImage image = image(4L, 1, false, "a.png");
        when(postRepository.findById(7L)).thenReturn(Optional.of(post));
        when(postImageRepository.findByPost_PostIdOrderByDisplayOrderAscCreatedAtAsc(7L)).thenReturn(List.of(image));

        List<PostImageResponse> images = postImageService.getImagesByPost(7L);

        assertEquals(1, images.size());
        assertEquals(4L, images.get(0).imageId());
        assertEquals("/uploads/posts/a.png", images.get(0).imageUrl());
    }

    @Test
    void deleteImage_RemovesFileAndRecordForTheOwner() {
        PostImage image = image(4L, 0, false, "a.png");
        when(postRepository.findById(7L)).thenReturn(Optional.of(post));
        when(postImageRepository.findByImageIdAndPost_PostId(4L, 7L)).thenReturn(Optional.of(image));

        postImageService.deleteImage(7L, 4L);

        verify(postImageRepository).delete(image);
    }

    @Test
    void deleteImage_RejectsAnotherUser() {
        security.when(SecurityUtils::getCurrentUserId).thenReturn(2L);
        when(postRepository.findById(7L)).thenReturn(Optional.of(post));

        assertThrows(ForbiddenException.class, () -> postImageService.deleteImage(7L, 4L));
        verify(postImageRepository, never()).delete(any(PostImage.class));
    }

    @Test
    void setCoverImage_ReplacesThePreviousCover() {
        PostImage first = image(4L, 0, true, "a.png");
        PostImage second = image(5L, 1, false, "b.png");
        when(postRepository.findById(7L)).thenReturn(Optional.of(post));
        when(postImageRepository.findByImageIdAndPost_PostId(5L, 7L)).thenReturn(Optional.of(second));
        when(postImageRepository.findFirstByPost_PostIdAndCoverImageTrue(7L)).thenReturn(Optional.of(first));
        when(postImageRepository.save(any(PostImage.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PostImageResponse response = postImageService.setCoverImage(7L, 5L);

        assertFalse(first.isCoverImage());
        assertTrue(response.coverImage());
        assertEquals(5L, response.imageId());
    }

    @Test
    void updateDisplayOrder_AppliesTheRequestedSequence() {
        PostImage first = image(4L, 0, false, "a.png");
        PostImage second = image(5L, 1, false, "b.png");
        when(postRepository.findById(7L)).thenReturn(Optional.of(post));
        when(postImageRepository.findByPost_PostIdOrderByDisplayOrderAscCreatedAtAsc(7L))
                .thenReturn(List.of(first, second), List.of(second, first));
        when(postImageRepository.save(any(PostImage.class))).thenAnswer(invocation -> invocation.getArgument(0));

        List<PostImageResponse> ordered = postImageService.updateDisplayOrder(7L, List.of(5L, 4L));

        assertEquals(0, second.getDisplayOrder());
        assertEquals(1, first.getDisplayOrder());
        assertEquals(List.of(5L, 4L), ordered.stream().map(PostImageResponse::imageId).toList());
    }

    private PostImage image(Long id, int order, boolean cover, String storedName) {
        PostImage image = new PostImage(post, storedName, storedName, "/uploads/posts/" + storedName, "image/png", 3L, order, cover);
        image.setImageId(id);
        return image;
    }
}
