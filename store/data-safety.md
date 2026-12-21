# Evade 1.0.0 (8): Google Play Data safety worksheet

Local draft. No Play Console answers were changed. Check this against the final console questionnaire before submission.

| Build component | Data collected | Purpose | Shared |
| --- | --- | --- | --- |
| Firebase Analytics / Installations | Installation and app-instance identifiers, app interactions, device/app metadata, purchase events | Analytics, app functionality | Service-provider processing |
| Firebase Remote Config | Installation identifiers and configuration/experiment metadata | App functionality, analytics | Service-provider processing |
| Firebase Auth / Google Sign-In (optional) | User ID, email, profile name | Account management, app functionality | Service-provider processing |
| Cloud Firestore (optional account) | User ID, scores, settings, cosmetic ownership, diamond grants/spends and transaction IDs | App functionality and cross-device progress | Service-provider processing |
| RevenueCat / Google Play Billing | Anonymous customer ID or signed-in Firebase UID, purchase history and transaction identifiers | App functionality, purchase verification and analytics | Service-provider processing |
| Google Mobile Ads / UMP | Device identifiers, ad interaction, diagnostic/performance data, approximate IP-derived location | Advertising, analytics, fraud prevention | Yes, advertising partners subject to consent |

The app works without an account. Account deletion is reachable from Settings. It deletes the Evade remote records and Firebase account and preserves local game data. Google Sign-In is optional. Apple sign-in is hidden. A feedback email is initiated in the user's mail application; no feedback text is sent to Analytics.

Collection by advertising SDKs depends on consent, permissions and SDK behavior. Consent refusal does not lock the offline game. Data is transmitted over HTTPS. Android has no iOS privacy-manifest equivalent; the iOS archive contains 37 valid manifests. The complete cross-platform disclosure categories and official SDK sources are in privacy-label.md.

Unresolved: the public Terms URL returns 200 but does not name Evade. The site is outside this task's permitted write scope.

## Crash diagnostics

Firebase Crashlytics collects crash reports, stack traces, device details and installation identifiers. We use these reports to diagnose crashes. We do not use them for advertising. Crash data is used for analytics and is not linked to an account or used for tracking.
