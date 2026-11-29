package com.application.blog.ai;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AiPromptServiceTest {

    private final AiPromptService prompts = new AiPromptService();

    @Test
    void buildsAPromptForEveryOperation() {
        String article = "Spring Boot keeps configuration close to the code.";

        for (AiOperation operation : AiOperation.values()) {
            String prompt = prompts.buildPrompt(operation, article);
            assertTrue(prompt.contains(article), operation.name());
            assertFalse(prompt.isBlank(), operation.name());
        }
    }

    @Test
    void keepsPercentSignsInTheArticle() {
        String prompt = prompts.buildPrompt(AiOperation.IMPROVE, "Save 20% of the time.");

        assertTrue(prompt.contains("Save 20% of the time."));
        assertTrue(prompt.contains("Do not invent facts."));
    }

    @Test
    void asksForFiveCommaSeparatedTags() {
        String prompt = prompts.buildPrompt(AiOperation.TAGS, "A short note about Redis.");

        assertTrue(prompt.contains("five"));
        assertTrue(prompt.contains("separated by commas"));
    }
}
