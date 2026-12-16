package com.mefriend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StorePurchaseVerificationResponse {
    private int coinsAdded;
    private int coinBalance;
    private String orderId;
    private boolean alreadyProcessed;
}
