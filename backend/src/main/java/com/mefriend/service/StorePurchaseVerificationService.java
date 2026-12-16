package com.mefriend.service;

import com.apple.itunes.storekit.model.Environment;
import com.apple.itunes.storekit.model.JWSTransactionDecodedPayload;
import com.apple.itunes.storekit.verification.SignedDataVerifier;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.auth.oauth2.GoogleCredentials;
import com.mefriend.dto.StorePurchaseVerificationRequest;
import com.mefriend.dto.StorePurchaseVerificationResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StorePurchaseVerificationService {

    private static final String ANDROID_PUBLISHER_SCOPE = "https://www.googleapis.com/auth/androidpublisher";
    private static final String ANDROID_PUBLISHER_BASE = "https://androidpublisher.googleapis.com/androidpublisher/v3";

    private final StorePurchaseCreditService creditService;
    private final ObjectMapper objectMapper;

    @Value("${google.play.package.name:}")
    private String googlePlayPackageName;

    @Value("${google.play.service.account.json:}")
    private String googlePlayServiceAccountJson;

    @Value("${apple.iap.bundle.id:com.kumarbikash415.MeFriendApp}")
    private String appleBundleId;

    @Value("${apple.iap.app.id:}")
    private String appleAppId;

    @Value("${apple.iap.allow-sandbox:false}")
    private boolean allowSandboxPurchases;

    public StorePurchaseVerificationResponse verifyAndCredit(StorePurchaseVerificationRequest request) {
        UUID userId = request.getUserId();
        return switch (request.getPlatform().toUpperCase()) {
            case "APPLE", "IOS" -> verifyApple(request, userId);
            case "GOOGLE", "ANDROID" -> verifyGoogle(request, userId);
            default -> throw new IllegalArgumentException("Unsupported store platform.");
        };
    }

    private StorePurchaseVerificationResponse verifyApple(StorePurchaseVerificationRequest request, UUID userId) {
        if (request.getPurchaseToken().length() > 12000) {
            throw new IllegalArgumentException("Invalid App Store transaction.");
        }

        try {
            String[] tokenParts = request.getPurchaseToken().split("\\.");
            if (tokenParts.length != 3) throw new IllegalArgumentException("Invalid App Store transaction.");

            JsonNode unverifiedPayload = objectMapper.readTree(Base64.getUrlDecoder().decode(tokenParts[1]));
            String rawEnvironment = unverifiedPayload.path("environment").asText("");
            Environment environment = Environment.fromValue(rawEnvironment);
            if (environment == Environment.SANDBOX && !allowSandboxPurchases) {
                throw new IllegalArgumentException("Sandbox purchases are disabled on this server.");
            }
            if (environment != Environment.PRODUCTION && environment != Environment.SANDBOX) {
                throw new IllegalArgumentException("Unsupported App Store transaction environment.");
            }

            Long appStoreId = appleAppId == null || appleAppId.isBlank() ? null : Long.valueOf(appleAppId);
            if (environment == Environment.PRODUCTION && appStoreId == null) {
                throw new IllegalStateException("Apple App Store ID is not configured on the server.");
            }
            try (InputStream rootCertificate = new ClassPathResource("apple-root-ca-g3.cer").getInputStream()) {
                SignedDataVerifier verifier = new SignedDataVerifier(
                        Set.of(rootCertificate), appleBundleId, appStoreId, environment, true);
                JWSTransactionDecodedPayload transaction = verifier.verifyAndDecodeTransaction(request.getPurchaseToken());

                if (!appleBundleId.equals(transaction.getBundleId())
                        || !request.getProductId().equals(transaction.getProductId())
                        || transaction.getTransactionId() == null
                        || transaction.getPurchaseDate() == null
                        || transaction.getRevocationDate() != null
                        || transaction.getAppAccountToken() == null
                        || !userId.equals(transaction.getAppAccountToken())) {
                    throw new IllegalArgumentException("The App Store transaction does not match this account or product.");
                }

                String currency = transaction.getCurrency();
                return creditService.creditVerifiedPurchase(
                        userId,
                        transaction.getProductId(),
                        request.getPurchaseToken(),
                        transaction.getTransactionId(),
                        currency,
                        transaction.getPurchaseDate());
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("App Store could not verify this purchase.", e);
        }
    }

    private StorePurchaseVerificationResponse verifyGoogle(StorePurchaseVerificationRequest request, UUID userId) {
        if (googlePlayPackageName == null || googlePlayPackageName.isBlank()
                || googlePlayServiceAccountJson == null || googlePlayServiceAccountJson.isBlank()) {
            throw new IllegalStateException("Google Play purchase verification is not configured on the server.");
        }
        if (request.getPurchaseToken().length() > 4000) {
            throw new IllegalArgumentException("Invalid Google Play purchase token.");
        }

        String productId = request.getProductId();
        var pack = creditService.packForProduct(productId);
        JsonNode purchase = getGooglePlayPurchase(productId, request.getPurchaseToken());
        if (!productId.equals(purchase.path("productId").asText())
                || purchase.path("purchaseState").asInt(-1) != 0
                || purchase.path("quantity").asInt(1) != 1
                || !sha256(userId.toString()).equals(purchase.path("obfuscatedExternalAccountId").asText())) {
            throw new IllegalArgumentException("Google Play could not verify this purchase for this account.");
        }

        String orderId = purchase.path("orderId").asText("");
        long purchaseTimeMillis = purchase.path("purchaseTimeMillis").asLong(0);
        if (orderId.isBlank() || purchaseTimeMillis <= 0) {
            throw new IllegalArgumentException("Google Play returned an incomplete purchase.");
        }

        StorePurchaseVerificationResponse result = creditService.creditVerifiedPurchase(
                userId, productId, request.getPurchaseToken(), orderId, "INR", purchaseTimeMillis);

        if (purchase.path("consumptionState").asInt(0) == 0) {
            consumeGooglePlayPurchase(productId, request.getPurchaseToken());
        }
        return result;
    }

    private JsonNode getGooglePlayPurchase(String productId, String purchaseToken) {
        try {
            GoogleCredentials credentials = GoogleCredentials.fromStream(
                            new ByteArrayInputStream(googlePlayServiceAccountJson.getBytes(StandardCharsets.UTF_8)))
                    .createScoped(Set.of(ANDROID_PUBLISHER_SCOPE));
            credentials.refreshIfExpired();
            String accessToken = credentials.getAccessToken().getTokenValue();
            URI uri = URI.create(ANDROID_PUBLISHER_BASE + "/applications/" + path(googlePlayPackageName)
                    + "/purchases/products/" + path(productId) + "/tokens/" + path(purchaseToken));
            HttpRequest httpRequest = HttpRequest.newBuilder(uri)
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Accept", "application/json")
                    .GET()
                    .build();
            HttpResponse<String> response = HttpClient.newHttpClient()
                    .send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new IllegalArgumentException("Google Play purchase verification failed.");
            }
            return objectMapper.readTree(response.body());
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Google Play purchase verification is unavailable.", e);
        }
    }

    private void consumeGooglePlayPurchase(String productId, String purchaseToken) {
        try {
            GoogleCredentials credentials = GoogleCredentials.fromStream(
                            new ByteArrayInputStream(googlePlayServiceAccountJson.getBytes(StandardCharsets.UTF_8)))
                    .createScoped(Set.of(ANDROID_PUBLISHER_SCOPE));
            credentials.refreshIfExpired();
            URI uri = URI.create(ANDROID_PUBLISHER_BASE + "/applications/" + path(googlePlayPackageName)
                    + "/purchases/products/" + path(productId) + "/tokens/" + path(purchaseToken) + ":consume");
            HttpRequest httpRequest = HttpRequest.newBuilder(uri)
                    .header("Authorization", "Bearer " + credentials.getAccessToken().getTokenValue())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("{}"))
                    .build();
            HttpResponse<String> response = HttpClient.newHttpClient()
                    .send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("Google Play could not mark the purchase as delivered.");
            }
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Google Play could not mark the purchase as delivered.", e);
        }
    }

    private String path(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }

    private String sha256(String value) {
        try {
            byte[] digest = java.security.MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is unavailable.", e);
        }
    }
}
