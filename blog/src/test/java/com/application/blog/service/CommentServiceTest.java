
package com.application.blog.service;

import com.application.blog.dto.CommentRequest;
import com.application.blog.dto.CommentResponse;
import com.application.blog.model.BlogPost;
import com.application.blog.model.Comment;
import com.application.blog.model.User;
import com.application.blog.exception.ForbiddenException;
import com.application.blog.exception.ResourceNotFoundException;
import com.application.blog.repository.CommentRepository;
import com.application.blog.repository.PostRepository;
import com.application.blog.repository.UserRepository;
import com.application.blog.security.SecurityUtils;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CommentServiceTest {

    @Mock
    private CommentRepository commentRepository;

    @Mock
    private PostRepository postRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private CommentService commentService;

    private User user;
    private BlogPost post;
    private Comment comment;
    private MockedStatic<SecurityUtils> security;

    @BeforeEach
    void setUp() {
        security = mockStatic(SecurityUtils.class);
        security.when(SecurityUtils::getCurrentUserId).thenReturn(1L);

        user = new User();
        user.setUserId(1L);
        user.setName("Demo User");

        post = new BlogPost();
        post.setPostId(1L);
        post.setTitle("Spring Boot Testing");

        comment = new Comment();
//        comment.setCommentId(1L);
        comment.setContent("Very useful article!");
        comment.setAuthor(user);
        comment.setPost(post);
    }

    @AfterEach
    void tearDown() {
        security.close();
    }

    private CommentRequest createRequest(String content, Long authorId) {
        CommentRequest request = new CommentRequest();
        request.setContent(content);
        return request;
    }

    // 1. Add comment successfully
    @Test
    void addComment_shouldCreateCommentSuccessfully() {
        CommentRequest request = createRequest("Great article!", 1L);

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(commentRepository.save(any(Comment.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        CommentResponse response = commentService.addComment(1L, request);

        assertNotNull(response);
        assertEquals("Great article!", response.getContent());
        assertEquals(1L, response.getPostId());
        assertEquals(1L, response.getAuthorId());
        assertEquals("Demo User", response.getAuthorName());

        verify(commentRepository).save(any(Comment.class));
    }

    // 2. Add comment when post does not exist
    @Test
    void addComment_shouldThrowExceptionWhenPostDoesNotExist() {
        CommentRequest request = createRequest("Great article!", 1L);

        when(postRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> commentService.addComment(99L, request)
        );

        verify(userRepository, never()).findById(anyLong());
        verify(commentRepository, never()).save(any(Comment.class));
    }

    // 3. Add comment when author does not exist
    @Test
    void addComment_shouldThrowExceptionWhenAuthorDoesNotExist() {
        CommentRequest request = createRequest("Great article!", 99L);

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        security.when(SecurityUtils::getCurrentUserId).thenReturn(99L);
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> commentService.addComment(1L, request)
        );

        verify(commentRepository, never()).save(any(Comment.class));
    }

    // 4. Get comments for a post
    @Test
    void getCommentsByPost_shouldReturnComments() {
        Comment secondComment = new Comment();
//        secondComment.setCommentId(2L);
        secondComment.setContent("Thanks for sharing!");
        secondComment.setAuthor(user);
        secondComment.setPost(post);

        when(commentRepository.findByPost_PostIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(comment, secondComment));

        List<CommentResponse> result = commentService.getCommentsByPost(1L);

        assertEquals(2, result.size());
        assertEquals("Very useful article!", result.get(0).getContent());
        assertEquals("Thanks for sharing!", result.get(1).getContent());

        verify(commentRepository)
                .findByPost_PostIdOrderByCreatedAtDesc(1L);
    }

    // 5. Get comments when there are no comments
    @Test
    void getCommentsByPost_shouldReturnEmptyListWhenNoCommentsExist() {
        when(commentRepository.findByPost_PostIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of());

        List<CommentResponse> result = commentService.getCommentsByPost(1L);

        assertTrue(result.isEmpty());
    }

    // 6. Update own comment successfully
    @Test
    void updateComment_shouldUpdateOwnComment() {
        CommentRequest request = createRequest("Updated comment!", 1L);

        when(commentRepository.findById(1L))
                .thenReturn(Optional.of(comment));

        when(commentRepository.save(any(Comment.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        CommentResponse response = commentService.updateComment(1L, request);

        assertEquals("Updated comment!", response.getContent());
        assertEquals(1L, response.getAuthorId());

        verify(commentRepository).save(comment);
    }

    // 7. Prevent another user from updating the comment
    @Test
    void updateComment_shouldThrowForbiddenExceptionForAnotherUser() {
        security.when(SecurityUtils::getCurrentUserId).thenReturn(2L);
        CommentRequest request = createRequest("Trying to update!", 2L);

        when(commentRepository.findById(1L))
                .thenReturn(Optional.of(comment));

        assertThrows(
                ForbiddenException.class,
                () -> commentService.updateComment(1L, request)
        );

        verify(commentRepository, never()).save(any(Comment.class));
    }

    // 8. Update nonexistent comment
    @Test
    void updateComment_shouldThrowExceptionWhenCommentDoesNotExist() {
        CommentRequest request = createRequest("Updated comment!", 1L);

        when(commentRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> commentService.updateComment(99L, request)
        );

        verify(commentRepository, never()).save(any(Comment.class));
    }

    // 9. Delete own comment successfully
    @Test
    void deleteComment_shouldDeleteOwnComment() {
        when(commentRepository.findById(1L))
                .thenReturn(Optional.of(comment));

        assertDoesNotThrow(() -> commentService.deleteComment(1L));

        verify(commentRepository).delete(comment);
    }

    // 10. Prevent another user from deleting the comment
    @Test
    void deleteComment_shouldThrowForbiddenExceptionForAnotherUser() {
        security.when(SecurityUtils::getCurrentUserId).thenReturn(2L);
        when(commentRepository.findById(1L))
                .thenReturn(Optional.of(comment));

        assertThrows(
                ForbiddenException.class,
                () -> commentService.deleteComment(1L)
        );

        verify(commentRepository, never()).delete(any(Comment.class));
    }

    // 11. Delete nonexistent comment
    @Test
    void deleteComment_shouldThrowExceptionWhenCommentDoesNotExist() {
        when(commentRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> commentService.deleteComment(99L)
        );

        verify(commentRepository, never()).delete(any(Comment.class));
    }
}
