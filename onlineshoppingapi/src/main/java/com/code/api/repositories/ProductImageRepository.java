package com.code.api.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.code.api.entity.ProductImage;

public interface ProductImageRepository extends JpaRepository<ProductImage, Long> {
    List<ProductImage> findByItem_ItemIdOrderByPrimaryImageDescImageIdAsc(int itemId);
    Optional<ProductImage> findFirstByItem_ItemIdAndPrimaryImageTrue(int itemId);

    @Modifying
    @Query("update ProductImage p set p.primaryImage = false where p.item.itemId = :itemId")
    void clearPrimaryForItem(@Param("itemId") int itemId);
}
