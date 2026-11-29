package com.application.blog.service;

import com.application.blog.dto.TagRequest;
import com.application.blog.dto.TagResponse;
import com.application.blog.exception.DuplicateResourceException;
import com.application.blog.model.Tag;
import com.application.blog.repository.TagRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class TagService {
    private final TagRepository tagRepository;
    public TagService(TagRepository tagRepository) {
        this.tagRepository = tagRepository;
    }
    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = "tags", allEntries = true)
    public TagResponse createTag(TagRequest tagRequest) {
        if (tagRepository.existsByNameIgnoreCase(tagRequest.getName())) {
            throw new DuplicateResourceException(
                    "Tag already exists with name: " + tagRequest.getName()
            );
        }

        if (tagRepository.findBySlug(tagRequest.getSlug()).isPresent()) {
            throw new DuplicateResourceException(
                    "Tag already exists with slug: " + tagRequest.getSlug()
            );
        }
        Tag tag = new Tag(
                tagRequest.getName().trim(),
                tagRequest.getSlug().trim().toLowerCase()
        );
        Tag saved = tagRepository.save(tag);
        return toResponse(saved);
    }
    @Cacheable(value = "tags", key = "'all'")
    public List<TagResponse> getAllTags() {
        return tagRepository.findAll().stream().map(this::toResponse).toList();
    }
    public Optional<TagResponse> getTagById(Long id) {
        return tagRepository.findById(id).map(this::toResponse);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = "tags", allEntries = true)
    public Optional<TagResponse> updateTag(Long id, TagRequest request){
        return tagRepository.findById(id).map(existing -> {
            existing.setName(request.getName().trim());
            existing.setSlug(request.getSlug().trim().toLowerCase());

            Tag updated = tagRepository.save(existing);
            return toResponse(updated);
        });
    }

    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = "tags", allEntries = true)
    public boolean deleteTag(Long id){
        if(!tagRepository.existsById(id)){
            return false;
        }
        tagRepository.deleteById(id);
        return true;
    }
    private TagResponse toResponse(Tag tag){
        return new TagResponse(
                tag.getTagId(),

                tag.getName(),
                tag.getSlug()
        );
    }
}
