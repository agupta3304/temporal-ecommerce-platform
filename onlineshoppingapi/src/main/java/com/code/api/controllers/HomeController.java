package com.code.api.controllers;

import java.util.List;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.code.api.dto.ProductImageResponse;
import com.code.api.entity.Category;
import com.code.api.entity.Item;
import com.code.api.entity.ProductImage;
import com.code.api.services.ICategoryService;
import com.code.api.services.IItemService;
import com.code.api.services.ProductImageService;

@RestController
@RequestMapping("/api/home")
public class HomeController {
    private final ICategoryService categoryService;
    private final IItemService itemService;
    private final ProductImageService imageService;
    
    public HomeController(ICategoryService categoryService, IItemService itemService,ProductImageService imageService) {
        this.categoryService = categoryService;
        this.itemService = itemService;
        this.imageService = imageService;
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
    @GetMapping("/item/{itemId}/images")
    public List<ProductImageResponse> list(@PathVariable int itemId) {
        return imageService.list(itemId);
    }

    @GetMapping(value = "/images/{imageId}")
    public ResponseEntity<byte[]> getImage(@PathVariable Long imageId) {
        ProductImage image = imageService.getImage(imageId);
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(image.getImageType()))
            .cacheControl(CacheControl.noCache())
            .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + image.getImageName().replace("\"", "") + "\"")
            .body(image.getImageData());
    }

    @GetMapping("/item/{id}")
    public Item getItemById(@PathVariable int id) {
        return itemService.getById(id);
    }
}
