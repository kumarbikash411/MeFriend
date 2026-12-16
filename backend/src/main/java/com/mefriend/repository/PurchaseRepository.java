package com.mefriend.repository;

import com.mefriend.entity.Purchase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PurchaseRepository extends JpaRepository<Purchase, UUID> {
    Optional<Purchase> findByPurchaseToken(String purchaseToken);
    Optional<Purchase> findByOrderId(String orderId);
}
