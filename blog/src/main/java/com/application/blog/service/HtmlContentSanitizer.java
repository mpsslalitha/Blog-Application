package com.application.blog.service;

import org.owasp.html.AttributePolicy;
import org.owasp.html.HtmlPolicyBuilder;
import org.owasp.html.PolicyFactory;
import org.springframework.stereotype.Service;

import java.util.Set;
import java.util.regex.Pattern;

@Service
public class HtmlContentSanitizer {
    private static final Pattern HTML_TAG = Pattern.compile("<\\s*/?\\s*[a-zA-Z][^>]*>");
    private static final Pattern UPLOAD_SRC = Pattern.compile("(?:^|/)uploads/posts/?([A-Za-z0-9._-]+)$");
    private static final Set<String> ALIGNS = Set.of("left", "center", "right");
    private static final Set<String> WIDTHS = Set.of("40", "70", "100");

    private final PolicyFactory policy = new HtmlPolicyBuilder()
            .allowElements("p", "br", "h1", "h2", "h3", "strong", "em", "u", "ul", "ol", "li", "blockquote", "a", "img")
            .allowAttributes("href").onElements("a")
            .allowAttributes("title").onElements("a")
            .allowStandardUrlProtocols()
            .allowAttributes("src").matching(uploadSrc())
            .onElements("img")
            .allowAttributes("alt").onElements("img")
            .allowAttributes("data-image-id").matching(digits())
            .onElements("img")
            .allowAttributes("data-align").matching(oneOf(ALIGNS))
            .onElements("img")
            .allowAttributes("data-width").matching(oneOf(WIDTHS))
            .onElements("img")
            .requireRelNofollowOnLinks()
            .toFactory();

    public String sanitize(String content) {
        if (content == null) {
            return "";
        }
        String trimmed = content.trim();
        if (trimmed.isEmpty() || !HTML_TAG.matcher(trimmed).find()) {
            return content;
        }
        return policy.sanitize(trimmed).trim();
    }

    public boolean isEffectivelyEmpty(String content) {
        if (content == null || content.isBlank()) {
            return true;
        }
        if (HTML_TAG.matcher(content).find() && content.toLowerCase().contains("<img")) {
            return false;
        }
        return plainText(content).isBlank();
    }

    public String plainText(String content) {
        if (content == null || content.isBlank()) {
            return "";
        }
        String withoutTags = content.replaceAll("(?i)<br\\s*/?>", " ")
                .replaceAll("<[^>]+>", " ")
                .replace("&nbsp;", " ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"");
        return withoutTags.replaceAll("\\s+", " ").trim();
    }

    public String excerpt(String content, int maxLength) {
        String plain = plainText(content);
        if (plain.length() <= maxLength) {
            return plain;
        }
        return plain.substring(0, maxLength).trim() + "…";
    }

    private static AttributePolicy uploadSrc() {
        return (elementName, attributeName, value) -> canonicalUploadSrc(value);
    }

    static String canonicalUploadSrc(String value) {
        if (value == null || value.contains("..") || value.contains("\\")) {
            return null;
        }
        String trimmed = value.trim();
        int query = trimmed.indexOf('?');
        if (query >= 0) {
            trimmed = trimmed.substring(0, query);
        }
        int hash = trimmed.indexOf('#');
        if (hash >= 0) {
            trimmed = trimmed.substring(0, hash);
        }
        var matcher = UPLOAD_SRC.matcher(trimmed);
        if (!matcher.find()) {
            return null;
        }
        return "/uploads/posts/" + matcher.group(1);
    }

    private static AttributePolicy digits() {
        return (elementName, attributeName, value) ->
                value != null && value.matches("\\d{1,18}") ? value : null;
    }

    private static AttributePolicy oneOf(Set<String> allowed) {
        return (elementName, attributeName, value) ->
                value != null && allowed.contains(value) ? value : null;
    }
}
