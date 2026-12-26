package com.code.api.controllers;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.code.api.entity.Category;
import com.code.api.entity.Item;
import com.code.api.services.ICategoryService;
import com.code.api.services.IItemService;

@RestController
@RequestMapping("/api/home")
public class HomeController {
    private final ICategoryService categoryService;
    private final IItemService itemService;

    public HomeController(ICategoryService categoryService, IItemService itemService) {
        this.categoryService = categoryService;
        this.itemService = itemService;
    }

    @GetMapping("/category/{id}")
    public Category getCategoryById(@PathVariable int id) {
        return categoryService.getCategoryById(id);
    }

    @GetMapping("/category")
    public List<Category> getAllCategories() {
        return categoryService.getAllCategory();
    }

    @GetMapping("/item")
    public List<Item> getAllItems() {
        return itemService.getAll();
    }

    @GetMapping("/item/{id}")
    public Item getItemById(@PathVariable int id) {
        return itemService.getById(id);
    }
}
