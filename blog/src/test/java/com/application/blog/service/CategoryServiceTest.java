
package com.application.blog.service;

import com.application.blog.dto.CategoryRequest;
import com.application.blog.dto.CategoryResponse;
import com.application.blog.model.Category;
import com.application.blog.exception.DuplicateResourceException;
import com.application.blog.model.Category;
import com.application.blog.repository.CategoryRepository;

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
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private CategoryService categoryService;

    private Category category;

    @BeforeEach
    void setUp() {
        category = new Category("Technology", "technology");
        category.setCategoryId(1L);
    }

    private CategoryRequest createRequest(String name, String slug) {
        CategoryRequest request = new CategoryRequest();
        request.setName(name);
        request.setSlug(slug);
        return request;
    }

    // 1. Create category successfully
    @Test
    void createCategory_shouldReturnCategoryResponse() {
        CategoryRequest request = createRequest("Technology", "technology");

        when(categoryRepository.existsByNameIgnoreCase("Technology"))
                .thenReturn(false);
        when(categoryRepository.findBySlug("technology"))
                .thenReturn(Optional.empty());
        when(categoryRepository.save(any(Category.class)))
                .thenReturn(category);

        CategoryResponse response = categoryService.createCategory(request);

        assertNotNull(response);
        assertEquals("Technology", response.getName());
        assertEquals("technology", response.getSlug());
        verify(categoryRepository).save(any(Category.class));
    }

    // 2. Normalize category name and slug
    @Test
    void createCategory_shouldTrimNameAndNormalizeSlug() {
        CategoryRequest request = createRequest(" Technology ", " TECH ");

        when(categoryRepository.existsByNameIgnoreCase(" Technology "))
                .thenReturn(false);
        when(categoryRepository.findBySlug(" TECH "))
                .thenReturn(Optional.empty());

        when(categoryRepository.save(any(Category.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        CategoryResponse response = categoryService.createCategory(request);

        assertEquals("Technology", response.getName());
        assertEquals("tech", response.getSlug());
    }

    // 3. Reject duplicate category name
    @Test
    void createCategory_shouldThrowExceptionWhenNameAlreadyExists() {
        CategoryRequest request = createRequest("Technology", "technology");

        when(categoryRepository.existsByNameIgnoreCase("Technology"))
                .thenReturn(true);

        assertThrows(
                DuplicateResourceException.class,
                () -> categoryService.createCategory(request)
        );

        verify(categoryRepository, never()).save(any(Category.class));
    }

    // 4. Reject duplicate category slug
    @Test
    void createCategory_shouldThrowExceptionWhenSlugAlreadyExists() {
        CategoryRequest request = createRequest("Programming", "technology");

        when(categoryRepository.existsByNameIgnoreCase("Programming"))
                .thenReturn(false);

        when(categoryRepository.findBySlug("technology"))
                .thenReturn(Optional.of(category));

        assertThrows(
                DuplicateResourceException.class,
                () -> categoryService.createCategory(request)
        );

        verify(categoryRepository, never()).save(any(Category.class));
    }

    // 5. Get all categories
    @Test
    void getAllCategories_shouldReturnAllCategories() {
        Category secondCategory = new  Category("Science", "science");

        when(categoryRepository.findAll())
                .thenReturn(List.of(category, secondCategory));

        List<CategoryResponse> result = categoryService.getAllCategories();

        assertEquals(2, result.size());
        assertEquals("Technology", result.get(0).getName());
        assertEquals("Science", result.get(1).getName());

        verify(categoryRepository).findAll();
    }

    // 6. Get category by ID
    @Test
    void getCategoryById_shouldReturnCategoryWhenExists() {
        when(categoryRepository.findById(1L))
                .thenReturn(Optional.of(category));

        Optional<CategoryResponse> result = categoryService.getCategoryById(1L);

        assertTrue(result.isPresent());
        assertEquals("Technology", result.get().getName());
    }

    // 7. Return empty when category does not exist
    @Test
    void getCategoryById_shouldReturnEmptyWhenCategoryDoesNotExist() {
        when(categoryRepository.findById(99L))
                .thenReturn(Optional.empty());

        Optional<CategoryResponse> result = categoryService.getCategoryById(99L);

        assertTrue(result.isEmpty());
    }

    // 8. Update category successfully
    @Test
    void updateCategory_shouldUpdateExistingCategory() {
        CategoryRequest request = createRequest("Development", "development");

        when(categoryRepository.findById(1L))
                .thenReturn(Optional.of(category));

        when(categoryRepository.save(any(Category.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Optional<CategoryResponse> result =
                categoryService.updateCategory(1L, request);

        assertTrue(result.isPresent());
        assertEquals("Development", result.get().getName());
        assertEquals("development", result.get().getSlug());

        verify(categoryRepository).save(category);
    }

    // 9. Update nonexistent category
    @Test
    void updateCategory_shouldReturnEmptyWhenCategoryDoesNotExist() {
        CategoryRequest request = createRequest("Development", "development");

        when(categoryRepository.findById(99L))
                .thenReturn(Optional.empty());

        Optional<CategoryResponse> result =
                categoryService.updateCategory(99L, request);

        assertTrue(result.isEmpty());
        verify(categoryRepository, never()).save(any(Category.class));
    }

    // 10. Delete category successfully
    @Test
    void deleteCategory_shouldDeleteWhenCategoryExists() {
        when(categoryRepository.existsById(1L))
                .thenReturn(true);

        boolean result = categoryService.deleteCategory(1L);

        assertTrue(result);
        verify(categoryRepository).deleteById(1L);
    }

    // 11. Do not delete nonexistent category
    @Test
    void deleteCategory_shouldReturnFalseWhenCategoryDoesNotExist() {
        when(categoryRepository.existsById(99L))
                .thenReturn(false);

        boolean result = categoryService.deleteCategory(99L);

        assertFalse(result);
        verify(categoryRepository, never()).deleteById(anyLong());
    }
}
