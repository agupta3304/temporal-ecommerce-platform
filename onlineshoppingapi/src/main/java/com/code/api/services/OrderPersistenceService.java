package com.code.api.services;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.code.api.dto.OrderLineRequest;
import com.code.api.dto.OrderRequestDTO;
import com.code.api.entity.Item;
import com.code.api.entity.ItemOrder;
import com.code.api.entity.ItemOrderDetails;
import com.code.api.entity.Users;
import com.code.api.repositories.OrderDetailsRepository;
import com.code.api.repositories.OrderRepository;

@Service
public class OrderPersistenceService {
    private final OrderRepository orderRepository;
    private final OrderDetailsRepository detailsRepository;

    public OrderPersistenceService(OrderRepository orderRepository, OrderDetailsRepository detailsRepository) {
        this.orderRepository = orderRepository;
        this.detailsRepository = detailsRepository;
    }

    @Transactional
    public ItemOrder persistOrder(OrderRequestDTO request, Users customer, List<Item> products,
         BigDecimal totalAmount, String gatewayOrderId) {
        LocalDateTime now = LocalDateTime.now();
        ItemOrder order = new ItemOrder();
        order.setCreatedAt(now);
        order.setOrderdate(now.toString());
        order.setTotalamount(totalAmount);
        order.setUsers(customer);
        order.setRazorpayOrderId(gatewayOrderId);
        order.setStatus("CREATED");
        order = orderRepository.save(order);

        for (int index = 0; index < request.getItems().size(); index++) {
            OrderLineRequest line = request.getItems().get(index);
            Item product = products.get(index);

            ItemOrderDetails detail = new ItemOrderDetails();
            detail.setProductname(product.getItemName());
            detail.setCategoryname(product.getCategory() == null
                    ? null : product.getCategory().getCategoryName());
            detail.setPrice(product.getItemPrice());
            detail.setQty(line.quantity());
            detail.setItemvalue(product.getItemPrice().multiply(BigDecimal.valueOf(line.quantity())));
            detail.setItemorder(order);
            detailsRepository.save(detail);
        }
        return order;
    }
}
