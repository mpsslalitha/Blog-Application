package com.application.blog.service;

import com.application.blog.config.UploadPaths;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {
    private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    @Value("${file.upload-dir}")
    private String uploadDir;

    @Value("${file.max-size}")
    private long maxFileSize;

    public String storeFile(MultipartFile file) {
        if(file == null || file.isEmpty()){
            throw new IllegalStateException("Image file is empty");
        }
        if(file.getSize() > maxFileSize){
            throw new IllegalStateException("Image size must not exceed 5MB");
        }
        if(!ALLOWED_TYPES.contains(file.getContentType())){
            throw  new IllegalArgumentException("Only JPEG, PNG, WebP images are allowed");
        }
        try{
            Path uploadPath = UploadPaths.directory(uploadDir).resolve("posts").normalize();
            Files.createDirectories(uploadPath);
            String originalFileName = file.getOriginalFilename();

            String extension = "";
            if(originalFileName != null && originalFileName.contains(".")){
                extension = originalFileName.substring(originalFileName.lastIndexOf("."));
            }

            String storedFileName = UUID.randomUUID() + extension;
            Path targetPath = uploadPath.resolve(storedFileName).normalize();

            if(!targetPath.startsWith(uploadPath)){
                throw new IllegalArgumentException("Invalid file path");
            }
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            return storedFileName;
        }
        catch (IOException e){
            throw new RuntimeException("Failed to store file " , e);
        }
    }
    public void deleteFile(String storedFileName) {

        try {
            Path uploadPath = UploadPaths.directory(uploadDir)
                    .resolve("posts")
                    .normalize();

            Path targetPath = uploadPath.resolve(storedFileName)
                    .normalize();

            if (!targetPath.startsWith(uploadPath)) {
                throw new IllegalArgumentException("Invalid file path");
            }

            Files.deleteIfExists(targetPath);

        } catch (IOException e) {
            throw new RuntimeException("Failed to delete image file", e);
        }
    }
}
