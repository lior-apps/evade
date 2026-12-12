# App Review notes: Evade: Dodge the Shapes 1.0.0 (build 11)

The text below the line is the Notes field in App Review Information (App Store Connect app 6846003344). It answers items 2 to 7 of Apple's Guideline 2.1 information request. Under 3600 characters.

---

Evade 1.0.0 (build 11). Answers to the Guideline 2.1 information request.

2. Purpose and audience
Evade is an arcade game for players who enjoy dodging shapes. Hold and drag to avoid shapes flying in from the edges. Six shapes move at three speeds. Earn 1 diamond for every 100 points. Spend diamonds on colors, shapes, trails, glows and themes in the Shop.

3. Setup and access
Evade saves progress locally. iOS offers no Evade sign-in or account sync. Only players still signed in from an earlier build see Settings > Privacy > Delete account. After identity verification, deletion removes synced Evade data and the Firebase account. Local data stays on the device.
First launch: a short tutorial (Skip is available). No tracking or ad consent prompts appear at launch. After the first completed run, an explanation screen introduces ad preferences before Google's consent form (where required) and the App Tracking Transparency prompt. Declining changes no features.
Main menu: Play, Shop, Scores, How to play, Settings.
Play: touch and drag to move. Lifting the finger ends the run. After a run ends, "Watch Ad to Continue" offers an optional rewarded ad when loaded.
Shop: tap an item to buy it with diamonds.
Diamond packs: tap the diamond balance on the main menu or Shop. The sheet lists "100 Diamonds", "500 Diamonds" and "1500 Diamonds" with App Store prices.
Remove Ads: Open Settings and tap Remove Ads. The sheet shows Remove Ads with its price, Restore Purchases, Privacy and Terms. Restore Purchases is also in Settings.
Game Center: "Game services" in Settings is optional. On Scores, "Online leaderboard" opens the High Score leaderboard (com.liorpolak.evade.highscore). Local high scores work offline.
Settings: audio, controls, Shake to send feedback, Purchases, and About (version, build, commit, copyright, evade@liorp.dev, Privacy, Terms, licenses).
Ads: a full-screen ad can show after a run from the third completed run and second session on, at most every 90 seconds and 8 times a day.

4. External services
- RevenueCat with Apple In-App Purchase: products, purchases and restore.
- Google AdMob with Google User Messaging Platform (UMP): ads and the consent form.
- Apple App Tracking Transparency: the tracking prompt.
- Firebase Analytics and Remote Config handle usage events and configuration. Firebase Auth and Cloud Firestore support deletion of existing accounts.
- Apple Game Center: optional sign-in and High Score leaderboard (com.liorpolak.evade.highscore).
The app has no custom backend of its own and no AI service.

5. Regional differences
The game works the same in every region with no locale gates. Google's consent form shows only where required, such as the EEA and UK. The app is in English.

6. Regulated industry and third-party material
Evade is a game outside any regulated industry. Diamonds buy cosmetics at fixed prices and cannot be cashed out, traded or sent. There are no random paid items.
Third-party material: three music tracks by Juhani Junkala (CC0) and Barlow Condensed font (SIL Open Font License). Sound effects and artwork are original.

7. In-App Purchases
The App Store shows local prices before purchase.
Product IDs start with com.liorpolak.evade.
- Remove Ads (.removeads), non-consumable. Turns off all ads.
- 100 Diamonds (.diamonds100), consumable. Adds 100 diamonds.
- 500 Diamonds (.diamonds500), consumable. Adds 500 diamonds.
- 1500 Diamonds (.diamonds1500), consumable. Adds 1500 diamonds.
Free: the whole game, scores and the tutorial. You can earn each cosmetic through play.
