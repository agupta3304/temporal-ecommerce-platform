package com.code.api.controllers;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.code.api.customexception.ResourceNotFoundException;
import com.code.api.entity.ItemOrder;
import com.code.api.entity.Users;
import com.code.api.repositories.OrderDetailsRepository;
import com.code.api.repositories.OrderRepository;
import com.code.api.responses.OrderLineResponse;

@RestController
@RequestMapping("/api/orderdetails")
public class OrderDetailsController {
    private final OrderDetailsRepository detailsRepository;
    private final OrderRepository orderRepository;

    public OrderDetailsController(OrderDetailsRepository detailsRepository, OrderRepository orderRepository) {
        this.detailsRepository = detailsRepository;
        this.orderRepository = orderRepository;
    }

    @GetMapping("/order/{orderId}")
    public List<OrderLineResponse> getOrderLines(@PathVariable int orderId,
            @AuthenticationPrincipal Users user) {
        ItemOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (order.getUsers() == null || order.getUsers().getId() != user.getId()) {
            throw new org.springframework.security.access.AccessDeniedException("Access denied");
        }
        return detailsRepository.findAllByItemorder_Orderid(orderId).stream()
                .map(line -> new OrderLineResponse(line.getItemorderid(), line.getProductname(),
                        line.getCategoryname(), line.getPrice(), line.getQty(), line.getItemvalue()))
                .toList();
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('ADMIN')")
    public List<OrderLineResponse> getAllForAdmin() {
        return detailsRepository.findAll().stream()
                .map(line -> new OrderLineResponse(line.getItemorderid(), line.getProductname(),
                        line.getCategoryname(), line.getPrice(), line.getQty(), line.getItemvalue()))
                .toList();
    }
}
