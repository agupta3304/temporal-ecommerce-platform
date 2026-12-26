package com.code.api.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;

import com.code.api.entity.ItemOrder;

public interface OrderRepository extends JpaRepository<ItemOrder, Integer> {
    ItemOrder findByRazorpayOrderId(String razorpayOrderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from ItemOrder o where o.razorpayOrderId = :orderId")
    Optional<ItemOrder> findByRazorpayOrderIdForUpdate(@Param("orderId") String orderId);
    List<ItemOrder> findAllByUsers_IdOrderByCreatedAtDesc(int userId);
}
