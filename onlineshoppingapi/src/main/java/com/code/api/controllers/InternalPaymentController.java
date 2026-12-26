package com.code.api.controllers;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.code.api.entity.ItemOrder;
import com.code.api.repositories.OrderRepository;
import com.code.api.services.PaymentPersistenceService;
import com.code.api.services.PaymentWorkflowService;

/** Called only by Temporal activities. Protected by a shared token, not a customer JWT. */
@RestController
@RequestMapping("/api/internal/payments/{orderId}")
public class InternalPaymentController {
    private final OrderRepository orders;
    private final PaymentWorkflowService workflow;
    private final PaymentPersistenceService persistence;
    private final String token;

    public InternalPaymentController(OrderRepository orders, PaymentWorkflowService workflow,
            PaymentPersistenceService persistence, @Value("${temporal.internal-token:}") String token) {
        this.orders = orders;
        this.workflow = workflow;
        this.persistence = persistence;
        this.token = token;
    }

    @PostMapping("/settle")
    public Map<String, String> settle(@PathVariable int orderId, @RequestBody Map<String, String> body,
            @RequestHeader(value = "X-Internal-Token", required = false) String given) {
        ItemOrder order = authorisedOrder(orderId, given);
        String paymentId = body.get("paymentId");
        if (paymentId == null || paymentId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "paymentId is required");
        }
        workflow.settle(order, paymentId);
        return Map.of("status", "PAID");
    }

    @PostMapping("/reconcile")
    public Map<String, String> reconcile(@PathVariable int orderId,
            @RequestHeader(value = "X-Internal-Token", required = false) String given) {
        return status(workflow.reconcile(authorisedOrder(orderId, given)));
    }

    @PostMapping("/expire")
    public Map<String, String> expire(@PathVariable int orderId,
            @RequestHeader(value = "X-Internal-Token", required = false) String given) {
        return status(persistence.expire(authorisedOrder(orderId, given).getRazorpayOrderId()));
    }

    @PostMapping("/cancel")
    public Map<String, String> cancel(@PathVariable int orderId,
            @RequestHeader(value = "X-Internal-Token", required = false) String given) {
        return status(persistence.cancel(authorisedOrder(orderId, given).getRazorpayOrderId()));
    }


private ItemOrder authorisedOrder(int orderId, String given) {

    System.out.println("Internal API token configured: "
            + (token != null && !token.isBlank()));

    System.out.println("Internal API token received: "
            + (given != null && !given.isBlank()));

    boolean matches = token != null && given != null
            && MessageDigest.isEqual(
                    token.getBytes(StandardCharsets.UTF_8),
                    given.getBytes(StandardCharsets.UTF_8));

    System.out.println("Internal API token matches: " + matches);

    if (token == null || token.length() < 16) {
        throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Internal API is not configured");
    }

    if (!matches) {
        throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Unauthorized");
    }

    return orders.findById(orderId)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Order not found"));
}


    private Map<String, String> status(String dbStatus) {
        return Map.of("status", "CREATED".equals(dbStatus) ? "AWAITING_PAYMENT" : dbStatus);
    }
}
