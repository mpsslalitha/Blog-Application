package com.application.blog.controller;

import com.application.blog.dto.PostRequest;
import com.application.blog.dto.PostResponse;
import com.application.blog.model.BlogPost;
import com.application.blog.service.PostService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/posts")
public class PostController {
    private final PostService postService;
    public PostController(PostService postService) {
        this.postService = postService;
    }

    @GetMapping
    public ResponseEntity<Page<PostResponse>> getAllPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "publishedAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String direction) {

        if (page < 0 || size < 1 || size > 50) {
            return ResponseEntity.badRequest().build();
        }

        return ResponseEntity.ok(
                postService.getAllPosts(page, size, sortBy, direction)
        );
    }
    @GetMapping("/{id}")
    public ResponseEntity<PostResponse> getPostById(@PathVariable Long id){
        return postService.getPostById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "Create a post",
            description = "Creates a new draft post for the authenticated user."
    )
    public ResponseEntity<PostResponse> createPost(@Valid @RequestBody PostRequest request){
        return ResponseEntity.status(HttpStatus.CREATED).body(postService.createPost(request));
    }
    @GetMapping("/published")
    public ResponseEntity<Page<PostResponse>> getPublishedPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "publishedAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String direction) {

        if (page < 0 || size < 1 || size > 50) {
            return ResponseEntity.badRequest().build();
        }

        return ResponseEntity.ok(
                postService.getPublishedPosts(page, size, sortBy, direction)
        );
    }

    @GetMapping("/my-posts")
    public ResponseEntity<List<PostResponse>> getMyPosts() {

        return ResponseEntity.ok(
                postService.getMyPosts()
        );
    }

    @GetMapping("/search")
    public ResponseEntity<List<PostResponse>> searchPosts(
            @RequestParam String title) {

        return ResponseEntity.ok(
                postService.searchPublishedPosts(title)
        );
    }

    @GetMapping("/category/{categoryId}")
    public ResponseEntity<List<PostResponse>> getPostsByCategory(
            @PathVariable Long categoryId) {

        return ResponseEntity.ok(
                postService.getPostsByCategory(categoryId)
        );
    }
    @GetMapping("/tag/{tagId}")
    public ResponseEntity<List<PostResponse>> getPostsByTag(
            @PathVariable Long tagId) {

        return ResponseEntity.ok(
                postService.getPostsByTag(tagId)
        );
    }
    @PutMapping("/{id}")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<PostResponse> updatePost(
            @PathVariable Long id,
            @Valid @RequestBody PostRequest request) {

        return postService.updatePost(id, request)
                .map(ResponseEntity::ok)
                .orElse(
                        ResponseEntity.notFound().build()
                );
    }
    // DELETE
    @DeleteMapping("/{id}")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> deletePost(
            @PathVariable Long id) {

        if (!postService.deletePost(id)) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.noContent().build();
    }

    // PUBLISH
    @PatchMapping("/{id}/publish")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<PostResponse> publishPost(
            @PathVariable Long id) {

        return postService.publishPost(id)
                .map(ResponseEntity::ok)
                .orElse(
                        ResponseEntity.notFound().build()
                );
    }

    // UNPUBLISH
    @PatchMapping("/{id}/unpublish")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<PostResponse> unpublishPost(
            @PathVariable Long id) {

        return postService.unpublishPost(id)
                .map(ResponseEntity::ok)
                .orElse(
                        ResponseEntity.notFound().build()
                );
    }
    @GetMapping("/filter")
    public ResponseEntity<Page<PostResponse>> filterPosts(
            @Parameter(description = "Search text in post title")
            @RequestParam(required = false) String title,
            @Parameter(description = "Category ID")
            @RequestParam(required = false) Long categoryId,
            @Parameter(description = "Tag ID")
            @RequestParam(required = false) Long tagId,
            @Parameter(description = "Page number, Starting from 0")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Number of records per page")
            @RequestParam(defaultValue = "10") int size,
            @Parameter(description = "Field used for sorting")
            @RequestParam(defaultValue = "publishedAt") String sortBy,
            @Parameter(description = "ASC or DESC")
            @RequestParam(defaultValue = "DESC") String direction) {

        if (page < 0 || size < 1 || size > 50) {
            return ResponseEntity.badRequest().build();
        }

        return ResponseEntity.ok(
                postService.filterPosts(
                        title,
                        categoryId,
                        tagId,
                        page,
                        size,
                        sortBy,
                        direction
                )
        );
    }
}
