package com.code.api.responses;

import java.math.BigDecimal;

public record PaymentOrderResponse(
        int orderId,
        String razorpayOrderId,
        BigDecimal amount,
        String currency,
        String razorpayKeyId) {
}
