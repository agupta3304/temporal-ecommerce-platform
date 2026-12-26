package com.code.api.controllers;

import java.util.List;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.code.api.dto.ProductImageResponse;
import com.code.api.entity.ProductImage;
import com.code.api.services.ProductImageService;

@RestController
@RequestMapping("/api/item")
public class ProductImageController {
    private final ProductImageService imageService;

    public ProductImageController(ProductImageService imageService) {
        this.imageService = imageService;
    }

    @PostMapping(value = "/{itemId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ProductImageResponse> upload(
            @PathVariable int itemId, @RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(201).body(imageService.upload(itemId, file));
    }

    @GetMapping("/{itemId}/images")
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

    @DeleteMapping("/images/{imageId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long imageId) {
        imageService.delete(imageId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/images/{imageId}/primary")
    @PreAuthorize("hasRole('ADMIN')")
    public ProductImageResponse makePrimary(@PathVariable Long imageId) {
        return imageService.makePrimary(imageId);
    }
}
