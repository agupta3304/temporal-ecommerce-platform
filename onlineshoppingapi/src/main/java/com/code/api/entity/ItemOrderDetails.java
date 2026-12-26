package com.code.api.entity;

import java.math.BigDecimal;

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
@Table(name = "itemorderdetails")
@Getter
@Setter
@NoArgsConstructor
public class ItemOrderDetails {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "itemorderid")
    private int itemorderid;

    @Column(name = "productname", nullable = false)
    private String productname;

    @Column(name = "categoryname")
    private String categoryname;

    @Column(name = "price", precision = 12, scale = 2, nullable = false)
    private BigDecimal price;

    @Column(name = "qty", nullable = false)
    private int qty;

    @Column(name = "itemvalue", precision = 12, scale = 2, nullable = false)
    private BigDecimal itemvalue;

    @ManyToOne(optional = false)
    @JoinColumn(name = "orderid", nullable = false)
    private ItemOrder itemorder;
}
