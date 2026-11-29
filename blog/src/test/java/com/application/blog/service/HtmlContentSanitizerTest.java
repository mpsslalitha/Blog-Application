package com.application.blog.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HtmlContentSanitizerTest {
    private final HtmlContentSanitizer sanitizer = new HtmlContentSanitizer();

    @Test
    void preservesPlainTextPosts() {
        String content = "Spring Boot tutorial content\nSecond line";

        assertEquals(content, sanitizer.sanitize(content));
        assertFalse(sanitizer.isEffectivelyEmpty(content));
        assertEquals("Spring Boot tutorial…", sanitizer.excerpt(content, 20));
    }

    @Test
    void keepsSafeArticleMarkupAndUploadImages() {
        String content = """
                <h2>Introduction</h2>
                <p>Spring Boot makes backend development <strong>easier</strong>.</p>
                <img src="/uploads/posts/diagram.png" alt="Architecture" data-image-id="4" data-align="center" data-width="100">
                """;

        String sanitized = sanitizer.sanitize(content);

        assertTrue(sanitized.contains("<h2>Introduction</h2>"));
        assertTrue(sanitized.contains("src=\"/uploads/posts/diagram.png\""));
        assertTrue(sanitized.contains("data-image-id=\"4\""));
        assertFalse(sanitizer.isEffectivelyEmpty(sanitized));
    }

    @Test
    void rewritesAbsoluteEditorImageUrlsToTheUploadPath() {
        String content = """
                <p>Before</p>
                <img src="http://localhost:4200/uploads/posts/photo.png" alt="Photo" data-image-id="8">
                <p>After</p>
                """;

        String sanitized = sanitizer.sanitize(content);

        assertTrue(sanitized.contains("src=\"/uploads/posts/photo.png\""));
        assertFalse(sanitized.contains("localhost"));
        assertTrue(sanitized.contains("Before"));
        assertTrue(sanitized.contains("After"));
    }

    @Test
    void repairsAnUploadPathThatIsMissingTheFolderSlash() {
        String sanitized = sanitizer.sanitize(
                "<img src=\"/uploads/postsphoto.png\" alt=\"Photo\" data-image-id=\"2\">"
        );

        assertTrue(sanitized.contains("src=\"/uploads/posts/photo.png\""));
    }

    @Test
    void removesScriptsHandlersAndUnsafeImageSources() {
        String content = """
                <p onclick="alert(1)">Hello<script>alert(1)</script></p>
                <iframe src="https://evil.example"></iframe>
                <a href="javascript:alert(1)">Click</a>
                <img src="https://evil.example/x.png" onerror="alert(1)">
                <img src="/uploads/posts/../secret.png">
                """;

        String sanitized = sanitizer.sanitize(content);

        assertFalse(sanitized.toLowerCase().contains("script"));
        assertFalse(sanitized.toLowerCase().contains("onclick"));
        assertFalse(sanitized.toLowerCase().contains("iframe"));
        assertFalse(sanitized.toLowerCase().contains("javascript"));
        assertFalse(sanitized.contains("evil.example"));
        assertFalse(sanitized.contains(".."));
        assertTrue(sanitized.contains("Hello"));
    }
}
