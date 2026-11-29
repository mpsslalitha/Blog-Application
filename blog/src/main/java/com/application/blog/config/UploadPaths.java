package com.application.blog.config;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

public final class UploadPaths {
    private UploadPaths() {
    }

    public static Path directory(String configured) {
        List<Path> candidates = candidates(configured);
        Path best = candidates.get(0);
        int bestCount = fileCount(best.resolve("posts"));
        for (int i = 1; i < candidates.size(); i++) {
            Path candidate = candidates.get(i);
            int count = fileCount(candidate.resolve("posts"));
            if (count > bestCount) {
                bestCount = count;
                best = candidate;
            }
        }
        return best;
    }

    public static List<Path> readableDirectories(String configured) {
        List<Path> readable = new ArrayList<>();
        Path writeDirectory = directory(configured);
        readable.add(writeDirectory);
        for (Path candidate : candidates(configured)) {
            if (!candidate.equals(writeDirectory) && Files.isDirectory(candidate.resolve("posts"))) {
                readable.add(candidate);
            }
        }
        return readable;
    }

    private static List<Path> candidates(String configured) {
        Path given = Paths.get(configured == null || configured.isBlank() ? "uploads" : configured);
        if (given.isAbsolute()) {
            return List.of(given.normalize());
        }

        LinkedHashSet<Path> roots = new LinkedHashSet<>();
        Path cursor = Paths.get("").toAbsolutePath().normalize();
        for (int i = 0; i < 4 && cursor != null; i++) {
            roots.add(cursor.resolve(given).normalize());
            roots.add(cursor.resolve("uploads").normalize());
            cursor = cursor.getParent();
        }
        return List.copyOf(roots);
    }

    private static int fileCount(Path directory) {
        if (!Files.isDirectory(directory)) {
            return 0;
        }
        try (var files = Files.list(directory)) {
            return (int) files.filter(Files::isRegularFile).count();
        } catch (IOException ex) {
            return 0;
        }
    }
}
