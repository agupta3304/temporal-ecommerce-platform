package com.code.api.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.code.api.entity.ItemOrderDetails;

public interface OrderDetailsRepository extends JpaRepository<ItemOrderDetails, Integer> {
    List<ItemOrderDetails> findAllByItemorder_Orderid(int orderId);
}
