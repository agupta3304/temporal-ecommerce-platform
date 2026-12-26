package com.code.api.services;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.code.api.customexception.ResourceNotFoundException;
import com.code.api.entity.Category;
import com.code.api.repositories.CategoryRepository;

@Service
@Transactional
public class CategoryService implements ICategoryService {
    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Override
    public Category createCategory(Category category) {
        category.setCategoryId(0);
        return categoryRepository.save(category);
    }

    @Override
    public Category updateCategory(Category category) {
        if (category.getCategoryId() == 0 || !categoryRepository.existsById(category.getCategoryId())) {
            throw new ResourceNotFoundException("Category not found");
        }
        return categoryRepository.save(category);
    }

    @Override
    public String deleteCategory(int id) {
        Category category = getCategoryById(id);
        categoryRepository.delete(category);
        return "Category deleted";
    }

    @Override
    @Transactional(readOnly = true)
    public Category getCategoryById(int id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category with id " + id + " not found"));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Category> getAllCategory() {
        return categoryRepository.findAll();
    }
}
