package com.application.blog.ai;

import com.application.blog.exception.GlobalExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class AiControllerTest {

    @Mock
    private AiService aiService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        LocalValidatorFactoryBean validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();
        mockMvc = MockMvcBuilders.standaloneSetup(new AiController(aiService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setValidator(validator)
                .build();
    }

    @Test
    void returnsGeneratedText() throws Exception {
        when(aiService.generate("A draft.", AiOperation.TITLE))
                .thenReturn(new com.application.blog.ai.dto.AiResponse("A clear title"));

        mockMvc.perform(post("/api/ai/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"text":"A draft.","operation":"TITLE"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.text").value("A clear title"));
    }

    @Test
    void rejectsBlankText() throws Exception {
        mockMvc.perform(post("/api/ai/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"text":"   ","operation":"IMPROVE"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("text: Text is required"));
    }

    @Test
    void rejectsAMissingOperation() throws Exception {
        mockMvc.perform(post("/api/ai/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"text":"A draft."}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("operation: Operation is required"));
    }

    @Test
    void rejectsTextThatIsTooLong() throws Exception {
        String text = "a".repeat(20001);
        mockMvc.perform(post("/api/ai/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"" + text + "\",\"operation\":\"SUMMARY\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("text: Text cannot exceed 20000 characters"));
    }

    @Test
    void rejectsAnUnknownOperation() throws Exception {
        mockMvc.perform(post("/api/ai/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"text":"A draft.","operation":"REWRITE"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("The request body is invalid. Check the text and operation."));
    }

    @Test
    void returnsTheAssistantFailure() throws Exception {
        when(aiService.generate("A draft.", AiOperation.GRAMMAR))
                .thenThrow(new AiServiceException(HttpStatus.SERVICE_UNAVAILABLE, "The writing assistant is temporarily unavailable. Please try again."));

        mockMvc.perform(post("/api/ai/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"text":"A draft.","operation":"GRAMMAR"}
                                """))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value("The writing assistant is temporarily unavailable. Please try again."));
    }
}
