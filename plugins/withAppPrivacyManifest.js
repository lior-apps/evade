const { copyFile } = require('node:fs/promises');
const path = require('node:path');
const { withFinalizedMod } = require('expo/config-plugins');

// Expo 54 merges stale linked flags and adds tracking keys even when omitted in config.
module.exports = function withAppPrivacyManifest(config) {
  return withFinalizedMod(config, [
    'ios',
    async (next) => {
      await copyFile(
        path.join(next.modRequest.projectRoot, 'privacy/PrivacyInfo.xcprivacy'),
        path.join(next.modRequest.platformProjectRoot, 'evade/PrivacyInfo.xcprivacy'),
      );
      return next;
    },
  ]);
};
