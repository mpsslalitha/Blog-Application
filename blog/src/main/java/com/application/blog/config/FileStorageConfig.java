package com.application.blog.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class FileStorageConfig implements WebMvcConfigurer {
    @Value("${file.upload-dir}")
    private String uploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry){
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(UploadPaths.readableDirectories(uploadDir).stream()
                        .map(path -> {
                            String location = path.toUri().toString();
                            return location.endsWith("/") ? location : location + "/";
                        })
                        .toArray(String[]::new));
    }
}
