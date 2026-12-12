// expo-game-services 0.0.4 dispatches presentation but creates the UIKit controller
// first. Run the entire Expo entry point on main, including initialization.
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const file = path.join(
  __dirname,
  '../node_modules/@tubinex/expo-game-services/ios/ExpoGameServicesModule.swift',
);
const original = readFileSync(file, 'utf8');
let source = original;
for (const name of ['showLeaderboards', 'showAchievements']) {
  const block = new RegExp(
    `AsyncFunction\\("${name}"\\) [^\\n]+\\n +self\\.presenter\\.${name}\\([^\\n]+\\n    }`,
  );
  const match = source.match(block)?.[0];
  if (!match) throw new Error(`Review Game Center thread handling for ${name}`);
  const fixed = `${match}.runOnQueue(.main)`;
  if (!source.includes(fixed)) source = source.replace(match, fixed);
}
if (source !== original) writeFileSync(file, source);
