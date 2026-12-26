package com.code.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.code.api.customexception.ResourceNotFoundException;
import com.code.api.entity.Category;
import com.code.api.repositories.CategoryRepository;
import com.code.api.services.CategoryService;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {
    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private CategoryService categoryService;

    @Test
    void getCategoryReturnsCategoryWhenItExists() {
        Category category = new Category();
        category.setCategoryId(1);
        category.setCategoryName("test");
        category.setCategoryDesc("test desc");
        when(categoryRepository.findById(1)).thenReturn(Optional.of(category));

        Category result = categoryService.getCategoryById(1);

        assertEquals("test", result.getCategoryName());
    }

    @Test
    void getCategoryThrowsWhenItDoesNotExist() {
        when(categoryRepository.findById(99)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> categoryService.getCategoryById(99));
    }
}
