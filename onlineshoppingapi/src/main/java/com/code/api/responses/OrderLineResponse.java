package com.code.api.responses;

import java.math.BigDecimal;

public record OrderLineResponse(
        int orderLineId,
        String productName,
        String categoryName,
        BigDecimal unitPrice,
        int quantity,
        BigDecimal lineTotal) {
}
