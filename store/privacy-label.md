# Evade 1.0.0 privacy disclosure worksheet

The build contains NSUserTrackingUsageDescription and requests ATT after Google's UMP consent flow and before starting Google Mobile Ads. App Privacy must be updated before submission of this build. ATT refusal does not prevent nonpersonalized ads when UMP permits ad requests. Privacy choices in Settings reopens the required UMP form.

Firebase project: lior-apps. Evade uses Firebase Analytics and Remote Config. Firebase Authentication and Cloud Firestore support sign-in, sync and account deletion. Remote Config uses Firebase installation identifiers for configuration delivery and analytics-based experiments. Custom events contain run statistics, cosmetic identifiers, interaction and purchase-funnel metadata, never user text or contact details. The plan property is free or removeads. PostHog is no longer an active provider.

App Store Connect answers for these SDKs (collected off-device):

| Data category | Purposes | Linked to identity | Tracking |
| --- | --- | --- | --- |
| Identifiers: User ID | Analytics, app functionality | Yes (installation-scoped identifiers) | No |
| Identifiers: Device ID | Analytics, third-party advertising | Yes | Yes for advertising identifiers when ATT allows |
| Usage Data: Product Interaction, Advertising Data | Analytics, app functionality, third-party advertising | Yes (installation-scoped identifiers) | Yes |
| Diagnostics: Crash Data, Performance Data, Other Diagnostic Data | Analytics, app functionality, third-party advertising | No | No |
| Location: Coarse Location (IP-derived by advertising SDK) | Third-party advertising, analytics | Yes (SDK/device identifiers) | Yes |
| Purchases: Purchase History | Analytics, app functionality | Yes | No |
| Contact Info: Email Address, Name | App functionality | Yes | No |
| User Content: Gameplay Content | App functionality | Yes | No |

Evade saves progress locally. Players can sign in with Apple or Google in Settings to sync progress. Firebase Authentication can store email, provider profile name and user ID. Firestore can store diamond grants and spends, granted transaction IDs, cosmetic ownership, best scores and settings under `users/{uid}/evade/state/records`. Signed-in players can choose Settings > Account > Delete account. After identity verification, deletion removes the account and its cloud data in all Lior Polak apps while keeping local data. If you sign in to Game Center, Apple receives your best score and associates it with your Game Center player profile.

Sources reviewed 2026-12-11:

- Firebase Apple SDK disclosures: https://firebase.google.com/docs/ios/app-store-data-collection
- Firebase installation identifiers: https://firebase.google.com/docs/projects/manage-installations
- Analytics collection controls: https://firebase.google.com/docs/analytics/ios/configure-data-collection
- Google Mobile Ads disclosures: https://developers.google.com/admob/ios/privacy/data-disclosure
- UMP / ATT sequencing: https://developers.google.com/admob/ios/privacy/strategies

The native SDK privacy manifests are included in the native archive. This document records the answers required for the new build; no App Store Connect answers were changed.

Android data safety: optional accounts collect email address, name, user IDs, purchase history and gameplay activity for app functionality. RevenueCat uses an anonymous identifier when signed out and the Firebase UID when signed in. Firebase and RevenueCat encrypt data in transit. Account deletion is available in Settings. Ads and Analytics disclosures above remain applicable.

RevenueCat: https://www.revenuecat.com/docs/platform-resources/apple-platform-resources/apple-app-privacy
Firebase Auth: https://firebase.google.com/docs/auth/ios/apple

## Crash diagnostics

Firebase Crashlytics collects crash reports, stack traces, device details and installation identifiers. We use these reports to diagnose crashes. We do not use them for advertising. Crash data is used for analytics and is not linked to an account or used for tracking.

## Optional iCloud sync

Settings can sync scores, diamond transactions, purchase IDs, cosmetics and gameplay settings through the user’s private iCloud storage. This is off by default. Turning it off leaves existing copies in iCloud. Deleting the app account does not delete the iCloud copy.
