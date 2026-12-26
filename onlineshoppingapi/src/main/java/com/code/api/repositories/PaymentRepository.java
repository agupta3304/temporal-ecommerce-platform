package com.code.api.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.code.api.entity.Payments;

public interface PaymentRepository extends JpaRepository<Payments, Integer> {
    Optional<Payments> findByOrder_Orderid(int orderId);
    Optional<Payments> findByRazorpayPaymentId(String razorpayPaymentId);
}
