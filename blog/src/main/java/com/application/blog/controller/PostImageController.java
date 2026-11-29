package com.application.blog.controller;

import com.application.blog.dto.ImageOrderRequest;
import com.application.blog.dto.PostImageResponse;
import com.application.blog.service.PostImageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/posts/{postId}/images")
public class PostImageController {
    private final PostImageService postImageService;

    public PostImageController(PostImageService postImageService) {
        this.postImageService = postImageService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
            summary = "Upload an image to a post",
            description = "Stores a JPEG, PNG, or WebP file of at most 5MB for a post owned by the authenticated user. The response includes the image id, public URL, display order, and cover flag."
    )
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<PostImageResponse> uploadImage(@PathVariable Long postId, @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(postImageService.uploadImage(postId, file));
    }

    @GetMapping
    @Operation(
            summary = "List images of a post",
            description = "Returns image metadata in display order. Published posts are public. Draft images are returned only to the post owner; other callers receive 404."
    )
    public ResponseEntity<List<PostImageResponse>> getImages(@PathVariable Long postId) {
        return ResponseEntity.ok(postImageService.getImagesByPost(postId));
    }

    @PutMapping("/order")
    @Operation(
            summary = "Reorder post images",
            description = "Sets display order from the supplied image ids. The list must contain every image belonging to the post exactly once."
    )
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<List<PostImageResponse>> updateOrder(
            @PathVariable Long postId,
            @RequestBody ImageOrderRequest request) {
        return ResponseEntity.ok(postImageService.updateDisplayOrder(postId, request.imageIds()));
    }

    @PutMapping("/{imageId}/cover")
    @Operation(
            summary = "Set the cover image",
            description = "Marks one image as the post cover and clears the previous cover image."
    )
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<PostImageResponse> setCoverImage(
            @PathVariable Long postId,
            @PathVariable Long imageId) {
        return ResponseEntity.ok(postImageService.setCoverImage(postId, imageId));
    }

    @DeleteMapping("/cover")
    @Operation(
            summary = "Clear the cover image",
            description = "Removes the cover designation. The image file remains available for the article."
    )
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> clearCoverImage(@PathVariable Long postId) {
        postImageService.clearCoverImage(postId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{imageId}")
    @Operation(
            summary = "Delete an image",
            description = "Deletes image metadata and the stored file for a post owned by the authenticated user."
    )
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> deleteImage(@PathVariable Long postId, @PathVariable Long imageId) {
        postImageService.deleteImage(postId, imageId);
        return ResponseEntity.noContent().build();
    }
}
