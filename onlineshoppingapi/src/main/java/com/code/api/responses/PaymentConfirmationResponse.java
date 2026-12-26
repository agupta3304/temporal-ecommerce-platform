package com.code.api.responses;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentConfirmationResponse(
        int paymentId,
        String razorpayPaymentId,
        BigDecimal amount,
        String status,
        LocalDateTime paidAt,
        int orderId) {
}
