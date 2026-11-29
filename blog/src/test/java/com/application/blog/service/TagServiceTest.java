
package com.application.blog.service;

import com.application.blog.dto.TagRequest;
import com.application.blog.dto.TagResponse;
import com.application.blog.model.Tag;
import com.application.blog.exception.DuplicateResourceException;
import com.application.blog.repository.TagRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TagServiceTest {

    @Mock
    private TagRepository tagRepository;

    @InjectMocks
    private TagService tagService;

    private Tag tag;

    @BeforeEach
    void setUp() {
        tag = new Tag("Java", "java");
        tag.setTagId(1L);
    }

    private TagRequest createRequest(String name, String slug) {
        TagRequest request = new TagRequest();
        request.setName(name);
        request.setSlug(slug);
        return request;
    }

    @Test
    void createTag_shouldReturnTagResponse() {
        TagRequest request = createRequest("Java", "java");

        when(tagRepository.existsByNameIgnoreCase("Java")).thenReturn(false);
        when(tagRepository.findBySlug("java")).thenReturn(Optional.empty());
        when(tagRepository.save(any(Tag.class))).thenReturn(tag);

        TagResponse response = tagService.createTag(request);

        assertNotNull(response);
//        assertEquals(1L, response.getTagId());
        assertEquals("Java", response.getName());
        assertEquals("java", response.getSlug());

        verify(tagRepository).save(any(Tag.class));
    }

    @Test
    void createTag_shouldTrimNameAndNormalizeSlug() {
        TagRequest request = createRequest(" Java ", " JAVA ");

        when(tagRepository.existsByNameIgnoreCase(" Java ")).thenReturn(false);
        when(tagRepository.findBySlug(" JAVA ")).thenReturn(Optional.empty());
        when(tagRepository.save(any(Tag.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TagResponse response = tagService.createTag(request);

        assertEquals("Java", response.getName());
        assertEquals("java", response.getSlug());
    }

    @Test
    void createTag_shouldThrowExceptionWhenNameAlreadyExists() {
        TagRequest request = createRequest("Java", "java");

        when(tagRepository.existsByNameIgnoreCase("Java")).thenReturn(true);

        assertThrows(
                DuplicateResourceException.class,
                () -> tagService.createTag(request)
        );

        verify(tagRepository, never()).save(any(Tag.class));
    }

    @Test
    void createTag_shouldThrowExceptionWhenSlugAlreadyExists() {
        TagRequest request = createRequest("Java Programming", "java");

        when(tagRepository.existsByNameIgnoreCase("Java Programming"))
                .thenReturn(false);
        when(tagRepository.findBySlug("java"))
                .thenReturn(Optional.of(tag));

        assertThrows(
                DuplicateResourceException.class,
                () -> tagService.createTag(request)
        );

        verify(tagRepository, never()).save(any(Tag.class));
    }

    @Test
    void getAllTags_shouldReturnAllTags() {
        Tag secondTag = new Tag("Spring Boot", "spring-boot");

        when(tagRepository.findAll()).thenReturn(List.of(tag, secondTag));

        List<TagResponse> result = tagService.getAllTags();

        assertEquals(2, result.size());
        assertEquals("Java", result.get(0).getName());
        assertEquals("Spring Boot", result.get(1).getName());

        verify(tagRepository).findAll();
    }

    @Test
    void getTagById_shouldReturnTagWhenExists() {
        when(tagRepository.findById(1L)).thenReturn(Optional.of(tag));

        Optional<TagResponse> result = tagService.getTagById(1L);

        assertTrue(result.isPresent());
        assertEquals("Java", result.get().getName());
    }

    @Test
    void getTagById_shouldReturnEmptyWhenTagDoesNotExist() {
        when(tagRepository.findById(99L)).thenReturn(Optional.empty());

        Optional<TagResponse> result = tagService.getTagById(99L);

        assertTrue(result.isEmpty());
    }

    @Test
    void updateTag_shouldUpdateExistingTag() {
        TagRequest request = createRequest("Java Core", "java-core");

        when(tagRepository.findById(1L)).thenReturn(Optional.of(tag));
        when(tagRepository.save(any(Tag.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Optional<TagResponse> result = tagService.updateTag(1L, request);

        assertTrue(result.isPresent());
        assertEquals("Java Core", result.get().getName());
        assertEquals("java-core", result.get().getSlug());

        verify(tagRepository).save(tag);
    }

    @Test
    void updateTag_shouldReturnEmptyWhenTagDoesNotExist() {
        TagRequest request = createRequest("Java Core", "java-core");

        when(tagRepository.findById(99L)).thenReturn(Optional.empty());

        Optional<TagResponse> result = tagService.updateTag(99L, request);

        assertTrue(result.isEmpty());
        verify(tagRepository, never()).save(any(Tag.class));
    }

    @Test
    void deleteTag_shouldDeleteWhenTagExists() {
        when(tagRepository.existsById(1L)).thenReturn(true);

        boolean result = tagService.deleteTag(1L);

        assertTrue(result);
        verify(tagRepository).deleteById(1L);
    }

    @Test
    void deleteTag_shouldReturnFalseWhenTagDoesNotExist() {
        when(tagRepository.existsById(99L)).thenReturn(false);

        boolean result = tagService.deleteTag(99L);

        assertFalse(result);
        verify(tagRepository, never()).deleteById(anyLong());
    }
}
