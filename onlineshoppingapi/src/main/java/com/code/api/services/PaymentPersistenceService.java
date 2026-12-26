package com.code.api.services;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.code.api.entity.ItemOrder;
import com.code.api.entity.Payments;
import com.code.api.repositories.OrderRepository;
import com.code.api.repositories.PaymentRepository;

@Service
public class PaymentPersistenceService {
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;

    public PaymentPersistenceService(OrderRepository orderRepository, PaymentRepository paymentRepository) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional
    public Payments markPaid(String razorpayOrderId, String razorpayPaymentId, int customerId) {
        return record(razorpayOrderId, razorpayPaymentId, customerId);
    }

    /** For signature-verified webhooks, where there is no logged-in customer. */
    @Transactional
    public Payments markPaidFromWebhook(String razorpayOrderId, String razorpayPaymentId) {
        return record(razorpayOrderId, razorpayPaymentId, null);
    }

    @Transactional
    public String expire(String razorpayOrderId) {
        return close(razorpayOrderId, "EXPIRED");
    }

    @Transactional
    public String cancel(String razorpayOrderId) {
        return close(razorpayOrderId, "CANCELLED");
    }

    /** The payment already recorded for an order. */
    @Transactional(readOnly = true)
    public Payments recorded(int orderId) {
        return paymentRepository.findByOrder_Orderid(orderId)
                .orElseThrow(() -> new IllegalStateException("Paid order has no payment record"));
    }

    private String close(String razorpayOrderId, String finalStatus) {
        ItemOrder order = orderRepository.findByRazorpayOrderIdForUpdate(razorpayOrderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        if ("CREATED".equalsIgnoreCase(order.getStatus())) {
            order.setStatus(finalStatus);
            orderRepository.save(order);
        }
        return order.getStatus();
    }

    private Payments record(String razorpayOrderId, String razorpayPaymentId, Integer customerId) {
        ItemOrder order = orderRepository.findByRazorpayOrderIdForUpdate(razorpayOrderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

        if (customerId != null && (order.getUsers() == null || order.getUsers().getId() != customerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot confirm this order");
        }

        if ("PAID".equalsIgnoreCase(order.getStatus())) {
            Payments existing = paymentRepository.findByOrder_Orderid(order.getOrderid())
                    .orElseThrow(() -> new IllegalStateException("Paid order has no payment record"));
            if (!existing.getRazorpayPaymentId().equals(razorpayPaymentId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Order is already paid with another payment");
            }
            return existing;
        }

        if (!"CREATED".equalsIgnoreCase(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order is not payable");
        }

        if (paymentRepository.findByRazorpayPaymentId(razorpayPaymentId).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Payment has already been recorded");
        }

        Payments payment = new Payments();
        payment.setOrder(order);
        payment.setRazorpayPaymentId(razorpayPaymentId);
        payment.setAmount(order.getTotalamount());
        payment.setStatus("SUCCESS");
        payment.setPaidAt(LocalDateTime.now());

        order.setStatus("PAID");
        orderRepository.save(order);
        return paymentRepository.save(payment);
    }
}
