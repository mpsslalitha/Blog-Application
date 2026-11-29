package com.application.blog.service;

import com.application.blog.dto.CategoryRequest;
import com.application.blog.dto.CategoryResponse;
import com.application.blog.exception.DuplicateResourceException;
import com.application.blog.model.Category;
import com.application.blog.repository.CategoryRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class CategoryService {
    private final CategoryRepository categoryRepository;
    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = "categories", allEntries = true)

    public CategoryResponse createCategory(CategoryRequest categoryRequest) {
        if (categoryRepository.existsByNameIgnoreCase(categoryRequest.getName())) {
            throw new DuplicateResourceException(
                    "Category already exists with name: " + categoryRequest.getName()
            );
        }
        if (categoryRepository.findBySlug(categoryRequest.getSlug()).isPresent()) {
            throw new DuplicateResourceException(
                    "Category already exists with slug: " + categoryRequest.getSlug()
            );
        }
        Category category = new Category(
                categoryRequest.getName().trim(),
                categoryRequest.getSlug().trim().toLowerCase()
        );
        Category savedCategory = categoryRepository.save(category);
        return toResponse(savedCategory);
    }
    @Cacheable(value = "categories", key = "'all'")
    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAll().stream().map(this::toResponse).toList();
    }
    public Optional<CategoryResponse> getCategoryById(Long id) {
        return categoryRepository.findById(id).map(this::toResponse);
    }
    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = "categories", allEntries = true)

    public Optional<CategoryResponse> updateCategory(Long id, CategoryRequest request){
        return categoryRepository.findById(id).map(existing -> {
            existing.setName(request.getName().trim());
            existing.setSlug(request.getSlug().trim().toLowerCase());

            Category updated = categoryRepository.save(existing);
            return toResponse(updated);
        });
    }
    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = "categories", allEntries = true)

    public boolean deleteCategory(Long id){
        if(!categoryRepository.existsById(id)){
            return false;
        }
        categoryRepository.deleteById(id);
        return true;
    }
    private CategoryResponse toResponse(Category category){
        return new CategoryResponse(category.getCategoryId(), category.getName(), category.getSlug());
    }
}
