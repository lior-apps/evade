# Evade purchase verification

Isolated Cloudflare Worker for Android's permanent `remove_ads` product. No database, user accounts, consumable sales or data shared with other apps. The account's default `workers.dev` hostname contains its existing account namespace; this Worker has separate code/config/secrets.

Deployment: https://evade-game.pages.dev

- `GET /health` reports worker availability and whether the service-account secret exists.
- `POST /verify-purchase` takes `{platform:"android",productId,purchaseToken,transactionId}` and grants only when Google Play returns the configured Evade package/product, a purchased and unconsumed transaction, and the exact order ID. Tokens and service-account credentials are never logged or returned.
- Responses are `{verified:false}` (including missing credentials, outages, malformed data and pending/cancelled transactions) or `{verified:true,productId,transactionId}`. No positive verification has been demonstrated against a real store purchase yet.

Run `npm ci` and `npm run check` in this directory; deploy with the app’s `web-deploy/README.md` Pages instructions. `jose` signs the service-account assertion with RS256; Google's OAuth token and Publisher APIs provide the authoritative result. Five tests cover actual RSA assertion signing/verification, provider result matching, invalid requests and fail-closed errors.

Before enabling client purchases, the app owner must confirm the Android package/SKU in `wrangler.jsonc`, grant an Evade service account Play Console purchase access, and provision its JSON key through `npx wrangler pages secret put GOOGLE_PLAY_SERVICE_ACCOUNT_JSON --project-name evade-game`. Never commit the key or place it in `EXPO_PUBLIC_*` variables. Confirm a real sandbox purchase and restore before release. Then set `EXPO_PUBLIC_PURCHASE_VERIFY_URL=https://evade-game.pages.dev/verify-purchase` for the app build. Until then leave the client URL empty, so Android cannot initiate a purchase.

Provider references: [purchase lookup](https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.products/get), [purchase states](https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.products), [service-account OAuth](https://developers.google.com/identity/protocols/oauth2/service-account).
