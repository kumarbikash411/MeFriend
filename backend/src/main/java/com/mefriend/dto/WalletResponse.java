package com.mefriend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WalletResponse {

    private UUID id;
    private UUID userId;
    private Integer coinBalance;
    private Integer totalCoinsEarned;
    private Integer totalCoinsSpent;
}
