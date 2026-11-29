package com.application.blog.service;

import com.application.blog.dto.CommentRequest;
import com.application.blog.dto.CommentResponse;
import com.application.blog.exception.ForbiddenException;
import com.application.blog.exception.ResourceNotFoundException;
import com.application.blog.model.BlogPost;
import com.application.blog.model.Comment;
import com.application.blog.model.User;
import com.application.blog.repository.CommentRepository;
import com.application.blog.repository.PostRepository;
import com.application.blog.repository.UserRepository;
import com.application.blog.security.SecurityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CommentService {
    private final CommentRepository commentRepository;
    private final PostRepository postRepository;
    private final UserRepository userRepository;
    public CommentService(CommentRepository commentRepository, PostRepository postRepository, UserRepository userRepository) {
        this.commentRepository = commentRepository;
        this.postRepository = postRepository;
        this.userRepository = userRepository;
    }
    public CommentResponse addComment(Long postId, CommentRequest request){
        BlogPost post = postRepository.findById(postId).orElseThrow(() -> new ResourceNotFoundException("post not found"));
        Long currentUserId = SecurityUtils.getCurrentUserId();
        User author = userRepository.findById(currentUserId).orElseThrow(() -> new ResourceNotFoundException("author not found"));
        Comment comment = new Comment();
        comment.setAuthor(author);
        comment.setPost(post);
        comment.setContent(request.getContent());
        Comment savedComment = commentRepository.save(comment);
        return toResponse(savedComment);
    }
    public List<CommentResponse> getCommentsByPost(Long postId){
        return commentRepository.findByPost_PostIdOrderByCreatedAtDesc(postId)
                .stream()
                .map(this::toResponse)
                .toList();
    }
    public CommentResponse updateComment(Long commentId, CommentRequest request){
        Comment comment = commentRepository.findById(commentId).orElseThrow(() -> new ResourceNotFoundException("comment not found"));
        if(!comment.getAuthor().getUserId().equals(SecurityUtils.getCurrentUserId())){
            throw new ForbiddenException("You are not allowed to update this comment");
        }
        comment.setContent(request.getContent());
        Comment updatedComment = commentRepository.save(comment);
        return toResponse(updatedComment);
    }
    public void deleteComment(Long commentId){
        Comment comment = commentRepository.findById(commentId).orElseThrow(() -> new ResourceNotFoundException("comment not found"));
        Long currentUserId = SecurityUtils.getCurrentUserId();
        if(!comment.getAuthor().getUserId().equals(currentUserId)){
            throw new ForbiddenException("You are not allowed to delete this comment");
        }
        commentRepository.delete(comment);
    }
    private CommentResponse toResponse(Comment comment){
        return new CommentResponse(
                comment.getCommentId(),
                comment.getContent(),
                comment.getPost().getPostId(),
                comment.getAuthor().getUserId(),
                comment.getAuthor().getName(),
                comment.getCreatedAt(),
                comment.getUpdatedAt()
        );
    }
}
