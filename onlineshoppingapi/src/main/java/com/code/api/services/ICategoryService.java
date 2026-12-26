package com.code.api.services;

import java.util.List;

import com.code.api.entity.*;

public interface ICategoryService {
public Category createCategory(Category category);
public Category updateCategory(Category category);
public String deleteCategory(int id);
public Category getCategoryById(int id);
public List<Category> getAllCategory();

}
