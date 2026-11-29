package com.application.blog.ai.dto;

import com.application.blog.ai.AiOperation;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AiRequest(
        @NotBlank(message = "Text is required")
        @Size(max = 20000, message = "Text cannot exceed 20000 characters")
        String text,
        @NotNull(message = "Operation is required") AiOperation operation
) {
}
