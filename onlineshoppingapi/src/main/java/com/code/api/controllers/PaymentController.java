package com.code.api.controllers;

import java.nio.charset.StandardCharsets;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.code.api.dto.ConfirmPaymentRequest;
import com.code.api.dto.OrderRequestDTO;
import com.code.api.entity.ItemOrder;
import com.code.api.entity.Payments;
import com.code.api.entity.Users;
import com.code.api.responses.PaymentConfirmationResponse;
import com.code.api.responses.PaymentOrderResponse;
import com.code.api.services.PaymentWorkflowService;
import com.code.api.services.RazorpayWebhookService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/payment")
public class PaymentController {
    private final PaymentWorkflowService paymentWorkflowService;

    private final RazorpayWebhookService webhookService;

    public PaymentController(PaymentWorkflowService paymentWorkflowService,
            RazorpayWebhookService webhookService) {
        this.paymentWorkflowService = paymentWorkflowService;
        this.webhookService = webhookService;
    }

    // Called by Razorpay, not the browser. The signature covers the exact bytes received.
    @PostMapping("/webhook")
    public ResponseEntity<Void> webhook(@RequestBody byte[] body,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        webhookService.handle(new String(body, StandardCharsets.UTF_8), signature);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/createorder")
    public ResponseEntity<PaymentOrderResponse> createOrder(@Valid @RequestBody OrderRequestDTO request,
            @AuthenticationPrincipal Users customer) {
        ItemOrder order = paymentWorkflowService.createOrder(request, customer);
        PaymentOrderResponse response = new PaymentOrderResponse(order.getOrderid(),
                order.getRazorpayOrderId(), order.getTotalamount(), "INR",
                paymentWorkflowService.getPublicKeyId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/confirmpayment")
    public ResponseEntity<PaymentConfirmationResponse> confirmPayment(
            @Valid @RequestBody ConfirmPaymentRequest request,
            @AuthenticationPrincipal Users customer) {
        Payments payment = paymentWorkflowService.confirmPayment(request, customer);
        return ResponseEntity.ok(new PaymentConfirmationResponse(payment.getId(),
                payment.getRazorpayPaymentId(), payment.getAmount(), payment.getStatus(),
                payment.getPaidAt(), payment.getOrder().getOrderid()));
    }
}
