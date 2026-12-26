package com.code.api.services;

import java.math.RoundingMode;

import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.code.api.entity.ItemOrder;
import com.code.api.repositories.OrderRepository;
import com.razorpay.Utils;

@Service
public class RazorpayWebhookService {
    private static final Logger log = LoggerFactory.getLogger(RazorpayWebhookService.class);

    private final OrderRepository orderRepository;
    private final PaymentPersistenceService paymentPersistenceService;
    private final String webhookSecret;
    private final TemporalBridge temporal;

    public RazorpayWebhookService(OrderRepository orderRepository,
            PaymentPersistenceService paymentPersistenceService,
            @Value("${razorpay.webhook_secret:}") String webhookSecret,
            TemporalBridge temporal) {
        this.temporal = temporal;
        this.orderRepository = orderRepository;
        this.paymentPersistenceService = paymentPersistenceService;
        this.webhookSecret = webhookSecret;
    }

    public void handle(String body, String signature) {
        verify(body, signature);

        JSONObject event = new JSONObject(body);
        String type = event.optString("event");
        if (!"payment.captured".equals(type) && !"order.paid".equals(type)) {
            return;
        }

        JSONObject payment = event.getJSONObject("payload").getJSONObject("payment").getJSONObject("entity");
        String paymentId = payment.getString("id");
        String orderId = payment.optString("order_id");

        ItemOrder order = orderRepository.findByRazorpayOrderId(orderId);
        if (order == null) {
            log.warn("Webhook for unknown order, payment {}", paymentId);
            return;
        }

        long expected = order.getTotalamount().movePointRight(2)
                .setScale(0, RoundingMode.UNNECESSARY).longValueExact();
        if (!"captured".equals(payment.optString("status"))
                || !"INR".equals(payment.optString("currency"))
                || payment.optLong("amount") != expected) {
            log.error("Webhook payment {} does not match order {}; review it manually", paymentId, order.getOrderid());
            return;
        }

        if (temporal.captured(order.getOrderid(), paymentId)) {
            return;
        }

        try {
            // Safe to repeat: Razorpay can deliver the same event more than once.
            paymentPersistenceService.markPaidFromWebhook(orderId, paymentId);
        } catch (ResponseStatusException ex) {
            if (ex.getStatusCode() != HttpStatus.CONFLICT) {
                throw ex;
            }
            log.error("Payment {} for order {} needs manual review: {}", paymentId, order.getOrderid(), ex.getReason());
        }
    }

    private void verify(String body, String signature) {
        if (webhookSecret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Webhook is not configured");
        }
        boolean valid = false;
        try {
            valid = signature != null && Utils.verifyWebhookSignature(body, signature, webhookSecret);
        } catch (Exception ex) {
            log.warn("Could not verify webhook signature", ex);
        }
        if (!valid) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid webhook signature");
        }
    }
}
