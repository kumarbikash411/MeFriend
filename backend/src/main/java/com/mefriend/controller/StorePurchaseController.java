package com.mefriend.controller;

import com.mefriend.dto.StorePurchaseVerificationRequest;
import com.mefriend.dto.StorePurchaseVerificationResponse;
import com.mefriend.service.StorePurchaseVerificationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/v1/purchases")
@RequiredArgsConstructor
public class StorePurchaseController {

    private final StorePurchaseVerificationService purchaseVerificationService;

    @PostMapping("/verify")
    public ResponseEntity<?> verifyPurchase(@Valid @RequestBody StorePurchaseVerificationRequest request) {
        try {
            StorePurchaseVerificationResponse response = purchaseVerificationService.verifyAndCredit(request);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
