package com.code.api.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "itemorder")
@Getter
@Setter
@NoArgsConstructor
public class ItemOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "orderid")
    private int orderid;

    @Column(name = "orderdate", nullable = false)
    private String orderdate;

    @Column(name = "totalamount", precision = 12, scale = 2, nullable = false)
    private BigDecimal totalamount;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "razorpayOrderId", unique = true)
    private String razorpayOrderId;

    @Column(name = "status", nullable = false, length = 30)
    private String status;

    @ManyToOne(optional = false)
    @JoinColumn(name = "userid", nullable = false)
    private Users users;
}
