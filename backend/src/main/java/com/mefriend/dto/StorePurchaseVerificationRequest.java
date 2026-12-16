package com.mefriend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class StorePurchaseVerificationRequest {
    @NotNull
    private UUID userId;

    @NotBlank
    private String platform;

    @NotBlank
    private String productId;

    @NotBlank
    private String purchaseToken;

    private String transactionId;

    private String obfuscatedAccountId;
}
