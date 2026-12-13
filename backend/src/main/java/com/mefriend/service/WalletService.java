package com.mefriend.service;

import com.mefriend.dto.WalletResponse;
import com.mefriend.entity.CoinTransaction;
import com.mefriend.entity.Wallet;
import com.mefriend.exception.InsufficientCoinsException;
import com.mefriend.exception.ResourceNotFoundException;
import com.mefriend.repository.CoinTransactionRepository;
import com.mefriend.repository.WalletRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class WalletService {

    private final WalletRepository walletRepository;
    private final CoinTransactionRepository coinTransactionRepository;

    @Transactional(readOnly = true)
    public WalletResponse getWalletByUserId(UUID userId) {
        Wallet wallet = walletRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Wallet not found for user: " + userId));
        return convertToWalletResponse(wallet);
    }

    @Transactional
    public void addCoins(UUID userId, int amount, String transactionType, String description, String referenceId) {
        Wallet wallet = walletRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Wallet not found for user: " + userId));

        int balanceBefore = wallet.getCoinBalance();
        int balanceAfter = balanceBefore + amount;

        wallet.setCoinBalance(balanceAfter);
        wallet.setTotalCoinsEarned(wallet.getTotalCoinsEarned() + amount);

        Wallet updatedWallet = walletRepository.save(wallet);

        // Create ledger entry
        CoinTransaction transaction = CoinTransaction.builder()
                .user(wallet.getUser())
                .wallet(updatedWallet)
                .transactionType(transactionType)
                .amount(amount)
                .balanceBefore(balanceBefore)
                .balanceAfter(balanceAfter)
                .referenceId(referenceId)
                .description(description)
                .build();

        coinTransactionRepository.save(transaction);
    }

    @Transactional
    public void deductCoins(UUID userId, int amount, String transactionType, String description, String referenceId) {
        Wallet wallet = walletRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Wallet not found for user: " + userId));

        if (wallet.getCoinBalance() < amount) {
            throw new InsufficientCoinsException(
                    "Insufficient coins. Available: " + wallet.getCoinBalance() + ", Required: " + amount
            );
        }

        int balanceBefore = wallet.getCoinBalance();
        int balanceAfter = balanceBefore - amount;

        wallet.setCoinBalance(balanceAfter);
        wallet.setTotalCoinsSpent(wallet.getTotalCoinsSpent() + amount);

        Wallet updatedWallet = walletRepository.save(wallet);

        // Create ledger entry
        CoinTransaction transaction = CoinTransaction.builder()
                .user(wallet.getUser())
                .wallet(updatedWallet)
                .transactionType(transactionType)
                .amount(-amount)
                .balanceBefore(balanceBefore)
                .balanceAfter(balanceAfter)
                .referenceId(referenceId)
                .description(description)
                .build();

        coinTransactionRepository.save(transaction);
    }

    private WalletResponse convertToWalletResponse(Wallet wallet) {
        return WalletResponse.builder()
                .id(wallet.getId())
                .userId(wallet.getUser().getId())
                .coinBalance(wallet.getCoinBalance())
                .totalCoinsEarned(wallet.getTotalCoinsEarned())
                .totalCoinsSpent(wallet.getTotalCoinsSpent())
                .build();
    }
}
