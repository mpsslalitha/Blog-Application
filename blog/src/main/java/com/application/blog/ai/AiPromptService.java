package com.application.blog.ai;

import org.springframework.stereotype.Service;

import java.util.EnumMap;
import java.util.Map;

@Service
public class AiPromptService {

    private static final String CONTENT_MARKER = "%s";
    private final Map<AiOperation, String> prompts = new EnumMap<>(AiOperation.class);

    public AiPromptService() {
        prompts.put(AiOperation.IMPROVE, """
                Improve the writing of the blog content below.
                Make the sentences clearer, more professional, and easier to read.
                Preserve the author's meaning. Do not invent facts.
                Return only the improved content.

                Content:
                %s
                """);

        prompts.put(AiOperation.GRAMMAR, """
                Correct grammar, spelling, and punctuation in the blog content below.
                Improve sentence structure only where it is needed to make the writing correct.
                Preserve the original tone and meaning.
                Return only the corrected content.

                Content:
                %s
                """);

        prompts.put(AiOperation.CONCISE, """
                Make the blog content below more concise.
                Remove unnecessary words and repeated sentences.
                Simplify lengthy explanations.
                Keep every important point.
                Return only the revised content.

                Content:
                %s
                """);

        prompts.put(AiOperation.EXPAND, """
                Expand the blog content below.
                Add useful explanations and smoother transitions between ideas.
                Keep the original topic and writing style.
                Do not invent statistics, references, or unsupported facts.
                Return only the expanded content.

                Content:
                %s
                """);

        prompts.put(AiOperation.TITLE, """
                Write one blog title for the article below.
                Make it relevant, specific, and engaging without clickbait.
                Keep it short enough for a blog title.
                Return only the title, without quotation marks.

                Content:
                %s
                """);

        prompts.put(AiOperation.SUMMARY, """
                Summarize the article below in two or three sentences.
                Include the important points and leave out anything that is not in the article.
                Return only the summary.

                Content:
                %s
                """);

        prompts.put(AiOperation.TAGS, """
                Suggest five short tags for the article below.
                Each tag should name a topic that is actually discussed.
                Do not repeat a tag.
                Return only the five tags, separated by commas, with no numbering or explanation.

                Content:
                %s
                """);
    }

    public String buildPrompt(AiOperation operation, String text) {
        String template = prompts.get(operation);
        if (template == null) {
            throw new IllegalArgumentException("Unsupported AI operation: " + operation);
        }
        String content = text == null ? "" : text;
        return template.replace(CONTENT_MARKER, content);
    }
}
