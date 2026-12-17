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

The IDs are already wired into the iOS and Android app code and the purchase-verification backend. The iOS bundle ID and Android package name are both `com.kumarbikash415.MeFriendApp`. Store products must still be created in each developer console; this repository cannot create them on your behalf.

## Create the products in App Store Connect

You need a role that can manage in-app purchases and an active Paid Apps Agreement.

1. Open [App Store Connect](https://appstoreconnect.apple.com/) and select **MeFriendApp**.
2. Open **Monetization → In-App Purchases**, choose **+**, and select **Consumable**.
3. Create each product ID from the table above. Use names such as **60 Coins** and descriptions such as **60 coins for use in MeFriend**.
4. Set the India price for each product to the intended price, add the required localization and review information, and save it.
5. Complete the Paid Apps Agreement and banking/tax details under **Business** so Apple can pay the developer proceeds.
6. Submit the first consumable IAP with a new app version for App Review. Apple notes that metadata can take up to an hour to appear in sandbox.

See Apple's [create consumable IAP guide](https://developer.apple.com/help/app-store-connect/manage-in-app-purchases/create-consumable-or-non-consumable-in-app-purchases) and [agreement setup](https://developer.apple.com/help/app-store-connect/manage-agreements/sign-and-update-agreements).

## Create the products in Google Play Console

The MeFriend app record in Play Console must use package `com.kumarbikash415.MeFriendApp`.

1. Open [Google Play Console](https://play.google.com/console/) and select the MeFriend app.
2. Go to **Monetize with Play → Products → One-time products** and choose **Create one-time product**.
3. Create each product ID from the table above. Set its name, description, and INR price.
4. Activate each product and make it available in the countries where the app is offered.
5. Upload a signed build to an internal-testing track and add your Google account as a license tester before testing checkout.
6. Give the Google Play service account access to the app and enable Android Publisher API access; set its JSON credentials in the backend environment as `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`.

See Google's [one-time product setup](https://support.google.com/googleplay/android-developer/answer/16430488?hl=en) and [billing policy](https://support.google.com/googleplay/android-developer/answer/9858738?hl=en).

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
