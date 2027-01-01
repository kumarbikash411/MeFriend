package com.mefriend.service;

import com.mefriend.dto.StorePurchaseVerificationResponse;
import com.mefriend.entity.CoinPack;
import com.mefriend.entity.Purchase;
import com.mefriend.entity.User;
import com.mefriend.repository.CoinPackRepository;
import com.mefriend.repository.PurchaseRepository;
import com.mefriend.repository.UserRepository;
import com.mefriend.repository.WalletRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StorePurchaseCreditService {

    private final PurchaseRepository purchaseRepository;
    private final CoinPackRepository coinPackRepository;
    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final WalletService walletService;

    @Transactional
    public StorePurchaseVerificationResponse creditVerifiedPurchase(
            UUID userId,
            String productId,
            String purchaseToken,
            String orderId,
            String currency,
            long purchaseTimeMillis) {

        String tokenHash = sha256(purchaseToken);
        CoinPack pack = packForProduct(productId);
        Purchase existing = purchaseRepository.findByPurchaseToken(tokenHash)
                .or(() -> purchaseRepository.findByOrderId(orderId))
                .orElse(null);

        if (existing != null) {
            if (!existing.getUser().getId().equals(userId)
                    || !existing.getCoinPack().getId().equals(pack.getId())) {
                throw new IllegalArgumentException("This store transaction has already been applied to another account.");
            }
            int balance = walletRepository.findByUserId(userId)
                    .orElseThrow(() -> new IllegalArgumentException("Wallet not found for purchase account."))
                    .getCoinBalance();
            return StorePurchaseVerificationResponse.builder()
                    .coinsAdded(0)
                    .coinBalance(balance)
                    .orderId(orderId)
                    .alreadyProcessed(true)
                    .build();
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Purchase account not found."));
        LocalDateTime purchaseTime = Instant.ofEpochMilli(purchaseTimeMillis)
                .atZone(ZoneOffset.UTC)
                .toLocalDateTime();

        purchaseRepository.save(Purchase.builder()
                .user(user)
                .coinPack(pack)
                .purchaseToken(tokenHash)
                .orderId(orderId)
                .amountPaise(pack.getPricePaise())
                .currency(currency == null || currency.isBlank() ? "INR" : currency)
                .status("completed")
                .purchaseTime(purchaseTime)
                .verifiedAt(LocalDateTime.now(ZoneOffset.UTC))
                .build());

        walletService.addCoins(userId, pack.getCoins(), "STORE_PURCHASE",
                "Store purchase: " + pack.getName(), orderId);
        int balance = walletRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found for purchase account."))
                .getCoinBalance();

        return StorePurchaseVerificationResponse.builder()
                .coinsAdded(pack.getCoins())
                .coinBalance(balance)
                .orderId(orderId)
                .alreadyProcessed(false)
                .build();
    }

    public CoinPack packForProduct(String productId) {
        Integer coins = switch (productId) {
            case "com.mefriend.coins.49" -> 49;
            case "com.mefriend.coins.99" -> 99;
            case "com.mefriend.coins.199" -> 199;
            case "com.mefriend.coins.499" -> 499;
            case "com.mefriend.coins.60" -> 60;
            case "com.mefriend.coins.260" -> 260;
            case "com.mefriend.coins.700" -> 700;
            case "com.mefriend.coins.1500" -> 1500;
            case "com.mefriend.coins.4000" -> 4000;
            case "com.mefriend.coins.9000" -> 9000;
            default -> throw new IllegalArgumentException("Unknown coin product.");
        };
        return coinPackRepository.findByCoinsAndIsActiveTrue(coins)
                .orElseThrow(() -> new IllegalStateException("Coin pack is missing from the database."));
    }

    private String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is unavailable.", e);
        }
    }
}
