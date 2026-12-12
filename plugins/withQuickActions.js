const { mkdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod, withInfoPlist } = require('expo/config-plugins');

const SHORTCUTS_XML = `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
    <shortcut
        android:shortcutId="play"
        android:enabled="true"
        android:shortcutShortLabel="@string/app_name"
        android:shortcutLongLabel="@string/app_name">
        <intent
            android:action="android.intent.action.VIEW"
            android:data="evade://play" />
    </shortcut>
</shortcuts>
`;

module.exports = function withQuickActions(config) {
  config = withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationShortcutItems = [
      {
        UIApplicationShortcutItemType: 'com.liorpolak.evade.play',
        UIApplicationShortcutItemTitle: 'Play',
        UIApplicationShortcutItemIconSymbolName: 'play.fill',
      },
    ];
    return mod;
  });

  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    const mainActivity = app?.activity?.find((a) => a.$?.['android:name'] === '.MainActivity');
    if (mainActivity) {
      mainActivity['meta-data'] = mainActivity['meta-data'] ?? [];
      if (
        !mainActivity['meta-data'].some((m) => m.$?.['android:name'] === 'android.app.shortcuts')
      ) {
        mainActivity['meta-data'].push({
          $: {
            'android:name': 'android.app.shortcuts',
            'android:resource': '@xml/shortcuts',
          },
        });
      }
    }
    return mod;
  });

  config = withDangerousMod(config, [
    'android',
    async (mod) => {
      const xmlDir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      mkdirSync(xmlDir, { recursive: true });
      writeFileSync(path.join(xmlDir, 'shortcuts.xml'), SHORTCUTS_XML);
      return mod;
    },
  ]);

  return config;
};
