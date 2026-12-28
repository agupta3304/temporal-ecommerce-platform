package com.code.api.dto;

public record ProductImageResponse(
    Long imageId,
    String imageName,
    String imageType,
    boolean primaryImage,
    String imageUrl
) {}
