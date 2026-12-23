# App Review notes for Evade 1.0.0 (build 28)

The text below the line answers items 2 to 7 of the Guideline 2.1 request.

---

Evade 1.0.0 (build 28)

2. Purpose and audience
Evade is an arcade game for players who like dodging shapes. Hold and drag to slip between six kinds of shapes. Earn one diamond per 100 points and spend diamonds on cosmetics in the Shop. It runs on iPhone and iPad.

3. Setup and access
No login or setup is needed. Progress is saved on the device. Every feature works on every supported iPhone and iPad. Nothing needs Apple Intelligence, HealthKit or special hardware.

Play: on first launch, tap Skip or finish the tutorial. On the menu, tap Play, then hold and drag to dodge. Lifting your finger ends the run. When a rewarded ad is available, a Continue run screen offers Watch ad to continue or End run. Game over then offers Retry, Share score and Menu.

High scores: on the menu, tap High scores. Tap Game Center leaderboard to open the leaderboard (com.liorpolak.evade.highscore). It works when you are signed in to Game Center.

Shop: on the menu, tap Shop or tap the diamond balance. Tap a category, then tap an item to buy it with diamonds or to equip it. Under Get diamonds, tap 100, 500 or 1500 to open Apple's purchase sheet.

Paid entry points: Shop, then Remove ads. Settings, then Plan, then Remove ads. Both open the Remove ads screen with the price, Buy, Restore Purchases, Terms and Privacy. Shop, then a diamond pack, opens Apple's purchase sheet directly. The upgrade screen does not open on its own.

Restore Purchases: on the menu, tap Settings, scroll to Purchases, then tap Restore Purchases.

Sign-in is optional: tap Settings, scroll to Account, then tap Sign in with Apple or Sign in with Google. Diamonds, cosmetics and scores then sync. To delete the account, tap Settings, Account, Delete account, then Delete account in the alert. Apple asks to confirm with your Apple ID when you signed in with Apple. Deleting removes the account's cloud data in all Lior Polak apps. Data on the device stays.

Settings, then Privacy, then Reset scores and settings keeps diamonds and owned cosmetics.

Ads: free players see an interstitial ad after some finished runs and can watch a rewarded ad to continue a run. Evade shows no banner. Remove ads turns all ads off. Tracking permission is optional and does not change gameplay.

Remote configuration: Firebase Remote Config sets ad frequency and caps, and when the upgrade screen and rating prompt first appear. It does not turn features on or off.

4. External services
RevenueCat and Apple In-App Purchase handle purchases and restores. Google AdMob serves ads. Google User Messaging Platform and Apple App Tracking Transparency handle consent. Firebase provides Analytics, Crashlytics for diagnostics, Remote Config, Authentication and Cloud Firestore for sign-in and sync. Apple Game Center hosts the optional leaderboard.

5. Regional differences
The game is in English. Gameplay is the same in all regions. Consent forms depend on local requirements, including in the EEA and UK. The App Store shows local prices.

6. Regulated industry and third-party material
Evade is a game outside any regulated industry. Diamonds buy cosmetics at fixed prices. They cannot be cashed out, traded or sent. There are no random paid items. Music by Juhani Junkala is licensed under CC0. Sound effects and artwork are original.

7. In-App Purchases
US App Store prices and product identifiers follow. No purchase has a free trial or an introductory offer.

- Remove Ads (com.liorpolak.evade.removeads) is a non-consumable that removes ads. It costs $1.99 through January 31, 2027, then $2.99.
- 100 Diamonds (com.liorpolak.evade.diamonds100) is a $0.99 consumable that adds 100 diamonds.
- 500 Diamonds (com.liorpolak.evade.diamonds500) is a $3.99 consumable that adds 500 diamonds.
- 1500 Diamonds (com.liorpolak.evade.diamonds1500) is a $9.99 consumable that adds 1500 diamonds.

All gameplay, scores and the tutorial are free. Players can earn every cosmetic through play.
