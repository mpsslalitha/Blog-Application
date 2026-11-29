package com.application.blog.dto;

import java.io.Serializable;

public record PostImageResponse (
        Long imageId,
        String fileName,
        String imageUrl,
        String contentType,
        Long fileSize,
        Integer displayOrder,
        boolean coverImage
) implements Serializable {
    private static final long serialVersionUID = 1L;

}