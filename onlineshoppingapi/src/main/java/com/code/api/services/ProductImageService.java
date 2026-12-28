package com.code.api.services;

import java.util.List;
import java.util.Set;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import com.code.api.customexception.ResourceNotFoundException;
import com.code.api.dto.ProductImageResponse;
import com.code.api.entity.Item;
import com.code.api.entity.ProductImage;
import com.code.api.repositories.ItemRepository;
import com.code.api.repositories.ProductImageRepository;

@Service
public class ProductImageService {
    private static final long MAX_IMAGE_SIZE = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_TYPES = Set.of(
        MediaType.IMAGE_JPEG_VALUE, MediaType.IMAGE_PNG_VALUE,
        MediaType.IMAGE_GIF_VALUE, "image/webp"
    );

    private final ProductImageRepository imageRepository;
    private final ItemRepository itemRepository;

    public ProductImageService(ProductImageRepository imageRepository, ItemRepository itemRepository) {
        this.imageRepository = imageRepository;
        this.itemRepository = itemRepository;
    }

    @Transactional
    public ProductImageResponse upload(int itemId, MultipartFile file) {
        Item item = itemRepository.findById(itemId)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + itemId));
        if (file == null || file.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please select an image.");
        if (file.getSize() > MAX_IMAGE_SIZE) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image must be 5 MB or smaller.");
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType.toLowerCase())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only JPEG, PNG, GIF and WebP images are allowed.");
        }
        try {
            ProductImage image = new ProductImage();
            image.setItem(item);
            image.setImageName(safeName(file.getOriginalFilename()));
            image.setImageType(contentType.toLowerCase());
            image.setImageData(file.getBytes());
            image.setPrimaryImage(imageRepository.findFirstByItem_ItemIdAndPrimaryImageTrue(itemId).isEmpty());
            return toResponse(imageRepository.save(image));
        } catch (java.io.IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to read the uploaded image.", ex);
        }
    }

    @Transactional(readOnly = true)
    public List<ProductImageResponse> list(int itemId) {
        if (!itemRepository.existsById(itemId)) throw new ResourceNotFoundException("Product not found: " + itemId);
        return imageRepository.findByItem_ItemIdOrderByPrimaryImageDescImageIdAsc(itemId)
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ProductImage getImage(Long imageId) {
        return imageRepository.findById(imageId)
            .orElseThrow(() -> new ResourceNotFoundException("Product image not found: " + imageId));
    }

    @Transactional
    public void delete(Long imageId) {
        ProductImage image = getImage(imageId);
        int itemId = image.getItem().getItemId();
        boolean wasPrimary = image.isPrimaryImage();
        imageRepository.delete(image);
        if (wasPrimary) {
            List<ProductImage> remaining = imageRepository.findByItem_ItemIdOrderByPrimaryImageDescImageIdAsc(itemId);
            if (!remaining.isEmpty()) {
                remaining.get(0).setPrimaryImage(true);
                imageRepository.save(remaining.get(0));
            }
        }
    }

    @Transactional
    public ProductImageResponse makePrimary(Long imageId) {
        ProductImage image = imageRepository.findById(imageId)
            .orElseThrow(() -> new ResourceNotFoundException("Product image not found: " + imageId));
        int itemId = image.getItem().getItemId();
        imageRepository.clearPrimaryForItem(itemId);
        image.setPrimaryImage(true);
        return toResponse(imageRepository.save(image));
    }

    private ProductImageResponse toResponse(ProductImage image) {
        return new ProductImageResponse(
            image.getImageId(),
            image.getImageName(),
            image.getImageType(),
            image.isPrimaryImage(),
            "/home/images/" + image.getImageId()
        );
    }

    private String safeName(String original) {
        if (original == null || original.isBlank()) return "product-image";
        String name = original.replaceAll("[^A-Za-z0-9._-]", "_");
        return name.length() > 255 ? name.substring(name.length() - 255) : name;
    }
}
