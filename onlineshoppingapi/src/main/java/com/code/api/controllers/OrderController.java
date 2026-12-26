package com.code.api.controllers;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.code.api.customexception.ResourceNotFoundException;
import com.code.api.entity.ItemOrder;
import com.code.api.entity.Users;
import com.code.api.repositories.OrderRepository;
import com.code.api.responses.OrderSummaryResponse;
import com.code.api.services.PaymentWorkflowService;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderRepository orderRepository;
    private final PaymentWorkflowService payments;

    public OrderController(OrderRepository orderRepository, PaymentWorkflowService payments) {
        this.payments = payments;
        this.orderRepository = orderRepository;
    }

    @GetMapping("/mine")
    public List<OrderSummaryResponse> getMyOrders(@AuthenticationPrincipal Users customer) {
        return orderRepository.findAllByUsers_IdOrderByCreatedAtDesc(customer.getId())
                .stream().map(this::toSummary).toList();
    }

    @GetMapping("/{id}")
    public OrderSummaryResponse getMyOrder(@PathVariable int id,
            @AuthenticationPrincipal Users customer) {
        ItemOrder order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (order.getUsers() == null || order.getUsers().getId() != customer.getId()) {
            throw new org.springframework.security.access.AccessDeniedException("Access denied");
        }
        return toSummary(order);
    }

    @PostMapping("/{id}/cancel")
    public OrderSummaryResponse cancel(@PathVariable int id, @AuthenticationPrincipal Users customer) {
        getMyOrder(id, customer); // ownership check
        payments.cancel(orderRepository.findById(id).orElseThrow());
        return getMyOrder(id, customer);
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('ADMIN')")
    public List<OrderSummaryResponse> getAllOrdersForAdmin() {
        return orderRepository.findAll().stream().map(this::toSummary).toList();
    }

    private OrderSummaryResponse toSummary(ItemOrder order) {
        return new OrderSummaryResponse(order.getOrderid(), order.getRazorpayOrderId(),
                order.getTotalamount(), order.getStatus(), order.getCreatedAt());
    }
}
