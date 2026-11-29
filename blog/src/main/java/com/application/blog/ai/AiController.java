package com.application.blog.ai;

import com.application.blog.ai.dto.AiRequest;
import com.application.blog.ai.dto.AiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
@Tag(name = "AI writing assistant", description = "Authenticated writing help powered by Gemini. The API key stays on the server.")
@SecurityRequirement(name = "bearerAuth")
public class AiController {
    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/generate")
    @Operation(
            summary = "Generate writing assistance",
            description = """
                    Runs one writing operation on the supplied text.
                    IMPROVE, GRAMMAR, CONCISE, and EXPAND edit the supplied passage.
                    TITLE, SUMMARY, and TAGS use the supplied article.
                    TAGS returns five comma-separated tags.
                    Requires a JWT. Text must be present and at most 20000 characters.
                    """
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Generated text",
                    content = @Content(schema = @Schema(implementation = AiResponse.class))),
            @ApiResponse(responseCode = "400", description = "Text is blank, too long, or the operation is missing or invalid"),
            @ApiResponse(responseCode = "401", description = "A valid JWT is required"),
            @ApiResponse(responseCode = "403", description = "The request was not authenticated"),
            @ApiResponse(responseCode = "502", description = "The assistant returned an empty response"),
            @ApiResponse(responseCode = "503", description = "The assistant is not configured or the provider is unavailable"),
            @ApiResponse(responseCode = "504", description = "The assistant timed out")
    })
    public ResponseEntity<AiResponse> generate(@Valid @RequestBody AiRequest aiRequest) {
        return ResponseEntity.ok(aiService.generate(aiRequest.text(), aiRequest.operation()));
    }
}
