package com.code.api.services;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.code.api.dto.ConfirmPaymentRequest;
import com.code.api.dto.OrderLineRequest;
import com.code.api.dto.OrderRequestDTO;
import com.code.api.entity.Item;
import com.code.api.entity.ItemOrder;
import com.code.api.entity.Payments;
import com.code.api.entity.Users;
import com.code.api.repositories.ItemRepository;
import com.code.api.repositories.OrderRepository;
import com.razorpay.RazorpayClient;
import com.razorpay.Utils;

@Service
public class PaymentWorkflowService {
    private static final Logger log = LoggerFactory.getLogger(PaymentWorkflowService.class);
    private final ItemRepository itemRepository;
    private final OrderRepository orderRepository;
    private final OrderPersistenceService orderPersistenceService;
    private final PaymentPersistenceService paymentPersistenceService;
    private final String razorpayKeyId;
    private final String razorpayKeySecret;

    private final TemporalBridge temporal;

    public PaymentWorkflowService(TemporalBridge temporal,
            ItemRepository itemRepository,
            OrderRepository orderRepository,
            OrderPersistenceService orderPersistenceService,
            PaymentPersistenceService paymentPersistenceService,
            @Value("${razorpay.key_id}") String razorpayKeyId,
            @Value("${razorpay.key_secret}") String razorpayKeySecret) {
        this.temporal = temporal;
        this.itemRepository = itemRepository;
        this.orderRepository = orderRepository;
        this.orderPersistenceService = orderPersistenceService;
        this.paymentPersistenceService = paymentPersistenceService;
        this.razorpayKeyId = razorpayKeyId;
        this.razorpayKeySecret = razorpayKeySecret;
    }

    public String getPublicKeyId() {
        return razorpayKeyId;
    }

    public ItemOrder createOrder(OrderRequestDTO request, Users customer) {
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order must contain at least one item");
        }

        BigDecimal totalAmount = BigDecimal.ZERO;
        List<Item> products = new ArrayList<>();

        for (OrderLineRequest line : request.getItems()) {
            Item item = itemRepository.findById(line.itemId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "Product " + line.itemId() + " not found"));
            if (line.quantity() < 1 || line.quantity() > 99) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid quantity");
            }
            if (item.getItemPrice() == null || item.getItemPrice().signum() <= 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Product price is invalid");
            }
            totalAmount = totalAmount.add(item.getItemPrice().multiply(BigDecimal.valueOf(line.quantity())));
            products.add(item);
        }

        if (totalAmount.signum() <= 0 || totalAmount.compareTo(new BigDecimal("1000000.00")) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order amount is outside the allowed range");
        }

        try {
            long amountInPaise = totalAmount.movePointRight(2)
                    .setScale(0, RoundingMode.UNNECESSARY).longValueExact();

            JSONObject options = new JSONObject();
            options.put("amount", amountInPaise);
            options.put("currency", "INR");
            options.put("receipt", "order_" + UUID.randomUUID());

            RazorpayClient client = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
            com.razorpay.Order gatewayOrder = client.orders.create(options);

            ItemOrder saved = orderPersistenceService.persistOrder(request, customer, products, totalAmount,
                    gatewayOrder.get("id"));
            temporal.start(saved.getOrderid());
            return saved;
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to create payment order", ex);
        }
    }

    public Payments confirmPayment(ConfirmPaymentRequest request, Users customer) {
        ItemOrder order = orderRepository.findByRazorpayOrderId(request.getRazorpayOrderId());
        
        
        if (order == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found");
        }
        if (order.getUsers() == null || order.getUsers().getId() != customer.getId()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot confirm this order");
        }

        try {
            JSONObject payload = new JSONObject();
            payload.put("razorpay_order_id", request.getRazorpayOrderId());
            payload.put("razorpay_payment_id", request.getRazorpayPaymentId());
            payload.put("razorpay_signature", request.getRazorpaySignature());
            if (!Utils.verifyPaymentSignature(payload, razorpayKeySecret)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid payment signature");
            }
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Could not verify signature for order {}", order.getOrderid(), ex);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment verification failed", ex);
        }

        // Through Temporal when enabled; direct settlement is the fallback. Both are idempotent.
        if (temporal.confirm(order.getOrderid(), request.getRazorpayPaymentId())) {
            return paymentPersistenceService.recorded(order.getOrderid());
        }
        return settle(order, request.getRazorpayPaymentId());
    }

    /** Checks the payment with Razorpay, captures it if needed and marks the order paid. */
    public Payments settle(ItemOrder order, String paymentId) {
        if ("EXPIRED".equals(order.getStatus()) || "CANCELLED".equals(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order is closed");
        }
        try {

            RazorpayClient client = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
            com.razorpay.Payment gatewayPayment = client.payments.fetch(paymentId);
            Object rawOrderId = gatewayPayment.get("order_id");
            Object rawStatus = gatewayPayment.get("status");
            Object rawCurrency = gatewayPayment.get("currency");
            Object rawAmount = gatewayPayment.get("amount");

            String gatewayOrderId = rawOrderId.toString();
            String gatewayStatus = rawStatus.toString();
            String gatewayCurrency = rawCurrency.toString();

            long gatewayAmount = Long.parseLong(rawAmount.toString());

            long expectedAmount = order.getTotalamount()
                    .movePointRight(2)
                    .setScale(0, RoundingMode.UNNECESSARY)
                    .longValueExact();

            if (!order.getRazorpayOrderId().equals(gatewayOrderId)
                    || !"INR".equalsIgnoreCase(gatewayCurrency)
                    || gatewayAmount != expectedAmount) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Gateway payment amount or order does not match");
            }

            // Capture the payment if it is only authorized
            if ("authorized".equalsIgnoreCase(gatewayStatus)) {

                JSONObject captureRequest = new JSONObject();
                captureRequest.put("amount", expectedAmount);
                captureRequest.put("currency", "INR");

                gatewayPayment = client.payments.capture(
                        paymentId,
                        captureRequest
                );

                Object rawCapturedStatus = gatewayPayment.get("status");
                gatewayStatus = rawCapturedStatus.toString();
            }

            // Finally, verify that the payment is captured
            if (!"captured".equalsIgnoreCase(gatewayStatus)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Payment is not captured");
            }
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Payment verification failed for order {}", order.getOrderid(), ex);
            // 502 so that Temporal retries a gateway outage.
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Payment verification failed", ex);
        }

        return paymentPersistenceService.markPaid(order.getRazorpayOrderId(),
                paymentId, order.getUsers().getId());
    }

    /** Customer cancellation. A paid order needs a refund, which is a separate operation. */
    public String cancel(ItemOrder order) {
        if (!temporal.cancel(order.getOrderid())) {
            if ("CREATED".equals(order.getStatus()) && "CREATED".equals(reconcile(order))) {
                paymentPersistenceService.cancel(order.getRazorpayOrderId());
            }
        }
        return orderRepository.findById(order.getOrderid()).orElseThrow().getStatus();
    }

    /** Last check before expiry: was a payment made that nobody told us about? */
    public String reconcile(ItemOrder order) {
        if (!"CREATED".equals(order.getStatus())) {
            return order.getStatus();
        }
        try {
            RazorpayClient client = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
            for (com.razorpay.Payment payment : client.orders.fetchPayments(order.getRazorpayOrderId())) {
                String status = String.valueOf((Object) payment.get("status"));
                if ("captured".equals(status) || "authorized".equals(status)) {
                    settle(order, String.valueOf((Object) payment.get("id")));
                    return "PAID";
                }
            }
            return order.getStatus();
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Could not reconcile order {}", order.getOrderid(), ex);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Reconciliation failed", ex);
        }
    }
}
