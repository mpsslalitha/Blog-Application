package com.application.blog.ai;

import com.application.blog.ai.dto.AiResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.google.genai.errors.ClientException;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AiServiceTest {

    @Mock
    private ChatClient.Builder builder;

    @Mock
    private ChatClient chatClient;

    @Mock
    private ChatClient.ChatClientRequestSpec requestSpec;

    @Mock
    private ChatClient.CallResponseSpec responseSpec;

    private AiService aiService;

    @BeforeEach
    void setUp() {
        when(builder.build()).thenReturn(chatClient);
        aiService = new AiService(builder, new AiPromptService(), "test-key");
    }

    @Test
    void sendsTheOperationPromptAndSystemInstructions() {
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.system(anyString())).thenReturn(requestSpec);
        when(requestSpec.user(anyString())).thenReturn(requestSpec);
        when(requestSpec.call()).thenReturn(responseSpec);
        when(responseSpec.content()).thenReturn("  Clearer writing.  ");

        AiResponse response = aiService.generate("A rough draft.", AiOperation.IMPROVE);

        assertEquals("Clearer writing.", response.text());
        verify(requestSpec).system(AiService.SYSTEM_PROMPT);
        ArgumentCaptor<String> prompt = ArgumentCaptor.forClass(String.class);
        verify(requestSpec).user(prompt.capture());
        assertTrue(prompt.getValue().contains("A rough draft."));
        assertTrue(prompt.getValue().contains("Do not invent facts."));
    }

    @Test
    void rejectsAMissingApiKeyBeforeCallingTheProvider() {
        AiService unconfigured = new AiService(builder, new AiPromptService(), "not-configured");

        AiServiceException exception = assertThrows(
                AiServiceException.class,
                () -> unconfigured.generate("Draft", AiOperation.TITLE)
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatus());
        assertTrue(exception.getMessage().contains("GEMINI_API_KEY"));
        assertFalse(exception.getMessage().contains("not-configured"));
    }

    @Test
    void rejectsAnEmptyProviderResponse() {
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.system(anyString())).thenReturn(requestSpec);
        when(requestSpec.user(anyString())).thenReturn(requestSpec);
        when(requestSpec.call()).thenReturn(responseSpec);
        when(responseSpec.content()).thenReturn("   ");

        AiServiceException exception = assertThrows(
                AiServiceException.class,
                () -> aiService.generate("Draft", AiOperation.SUMMARY)
        );

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatus());
    }

    @Test
    void hidesProviderFailures() {
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.system(anyString())).thenReturn(requestSpec);
        when(requestSpec.user(anyString())).thenReturn(requestSpec);
        when(requestSpec.call()).thenThrow(new RuntimeException("invalid key sk-live-secret"));

        AiServiceException exception = assertThrows(
                AiServiceException.class,
                () -> aiService.generate("Draft", AiOperation.GRAMMAR)
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatus());
        assertFalse(exception.getMessage().contains("sk-live-secret"));
    }

    @Test
    void reportsRateLimitsWithoutTheProviderBody() {
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.system(anyString())).thenReturn(requestSpec);
        when(requestSpec.user(anyString())).thenReturn(requestSpec);
        when(requestSpec.call()).thenThrow(HttpClientErrorException.create(
                HttpStatus.TOO_MANY_REQUESTS,
                "quota exceeded for key sk-live-secret",
                null,
                new byte[0],
                null
        ));

        AiServiceException exception = assertThrows(
                AiServiceException.class,
                () -> aiService.generate("Draft", AiOperation.CONCISE)
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatus());
        assertTrue(exception.getMessage().contains("busy"));
        assertFalse(exception.getMessage().contains("sk-live-secret"));
    }

    @Test
    void reportsARejectedModelWithoutTheProviderBody() {
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.system(anyString())).thenReturn(requestSpec);
        when(requestSpec.user(anyString())).thenReturn(requestSpec);
        when(requestSpec.call()).thenThrow(new RuntimeException(
                "Failed to generate content",
                new ClientException(404, "NOT_FOUND", "models/gemini-2.5-flash is not found for key sk-live-secret")
        ));

        AiServiceException exception = assertThrows(
                AiServiceException.class,
                () -> aiService.generate("Draft", AiOperation.IMPROVE)
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatus());
        assertTrue(exception.getMessage().contains("model"));
        assertFalse(exception.getMessage().contains("sk-live-secret"));
    }

    @Test
    void reportsARejectedApiKeyWithoutTheProviderBody() {
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.system(anyString())).thenReturn(requestSpec);
        when(requestSpec.user(anyString())).thenReturn(requestSpec);
        when(requestSpec.call()).thenThrow(new RuntimeException(
                "Failed to generate content",
                new ClientException(400, "INVALID_ARGUMENT", "API key not valid. Please pass a valid API key. sk-live-secret")
        ));

        AiServiceException exception = assertThrows(
                AiServiceException.class,
                () -> aiService.generate("Draft", AiOperation.TITLE)
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatus());
        assertTrue(exception.getMessage().contains("GEMINI_API_KEY"));
        assertFalse(exception.getMessage().contains("sk-live-secret"));
    }

    @Test
    void reportsATimeout() {
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.system(anyString())).thenReturn(requestSpec);
        when(requestSpec.user(anyString())).thenReturn(requestSpec);
        when(requestSpec.call()).thenThrow(new ResourceAccessException("Read timed out"));

        AiServiceException exception = assertThrows(
                AiServiceException.class,
                () -> aiService.generate("Draft", AiOperation.EXPAND)
        );

        assertEquals(HttpStatus.GATEWAY_TIMEOUT, exception.getStatus());
    }
}
