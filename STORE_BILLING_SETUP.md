# Store billing setup

Coin packs use consumable in-app products. The app opens the platform checkout: Apple App Store on iOS and Google Play Billing on Android. The store presents payment methods available to the customer's account. MeFriend does not collect card details or open Google Pay directly.

## Product IDs

Create each ID as a **consumable** product in App Store Connect and as a **one-time in-app product** in Google Play Console. Set the local prices in each store; the app reads the localized price from the store.

| Product ID | Coins | Current reference price |
| --- | ---: | ---: |
| `com.mefriend.coins.60` | 60 | ₹10 |
| `com.mefriend.coins.260` | 260 | ₹40 |
| `com.mefriend.coins.700` | 700 | ₹99 |
| `com.mefriend.coins.1500` | 1,500 | ₹199 |
| `com.mefriend.coins.4000` | 4,000 | ₹499 |
| `com.mefriend.coins.9000` | 9,000 | ₹999 |

## Server configuration

The app must use the Spring backend for live purchases, not `MockAPIServer.js`. Set `EXPO_PUBLIC_API_URL` to the deployed backend base URL ending in `/api/v1`. The app disables checkout while pointed at the local mock API.

Configure these backend environment variables:

- `GOOGLE_PLAY_PACKAGE_NAME=com.kumarbikash415.MeFriendApp`
- `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`: service account JSON with Google Play Developer API access
- `APPLE_IAP_BUNDLE_ID=com.kumarbikash415.MeFriendApp`
- `APPLE_APP_STORE_ID`: numeric App Store app ID for production verification
- `APPLE_IAP_ALLOW_SANDBOX=true` only on a test server; keep it `false` in production

The App Store transaction root certificate is included at `backend/src/main/resources/apple-root-ca-g3.cer`. Purchase tokens are verified server-side and deduplicated before coins are credited.

## Build and test checkout

`expo-iap` uses native StoreKit and Google Play Billing modules, which Expo Go does not include. Create and install a custom development build after the store products and server configuration are ready:

```sh
cd frontend/MeFriendApp
npx expo run:ios
# or
npx expo run:android
```

Use App Store sandbox testers and a Play internal-testing track to test store transactions. A purchase is not credited if server verification fails.
