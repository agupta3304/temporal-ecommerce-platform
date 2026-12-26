package com.code.api.responses;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record OrderSummaryResponse(
        int orderId,
        String razorpayOrderId,
        BigDecimal totalAmount,
        String status,
        LocalDateTime createdAt) {
}
