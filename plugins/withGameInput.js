const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
  withAppDelegate,
  withXcodeProject,
} = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');
module.exports = (config) => {
  config = withAppDelegate(config, (next) => {
    if (!next.modResults.contents.includes('RCTSetDispatchW3CPointerEvents(true)'))
      next.modResults.contents = next.modResults.contents.replace(
        '    let delegate = ReactNativeDelegate()',
        '    RCTSetDispatchW3CPointerEvents(true)\n    let delegate = ReactNativeDelegate()',
      );
    return next;
  });
  config = withMainApplication(config, (next) => {
    if (!next.modResults.contents.includes('ReactFeatureFlags.dispatchPointerEvents = true'))
      next.modResults.contents = next.modResults.contents.replace(
        'super.onCreate()',
        'super.onCreate()\n    com.facebook.react.config.ReactFeatureFlags.dispatchPointerEvents = true',
      );
    const marker = 'PackageList(this).packages.apply {';
    if (!next.modResults.contents.includes('add(EvadeInputPackage())'))
      next.modResults.contents = next.modResults.contents.replace(
        marker,
        `${marker}\n              add(EvadeInputPackage())`,
      );
    return next;
  });
  config = withAndroidManifest(config, addScoreProvider);
  config = withDangerousMod(config, [
    'android',
    (next) => {
      const main = path.join(next.modRequest.platformProjectRoot, 'app/src/main');
      for (const name of ['EvadeInputPackage.kt', 'EvadeScoreCard.kt']) {
        fs.copyFileSync(
          path.join(__dirname, 'native', name),
          path.join(main, 'java/com/liorpolak/evade', name),
        );
      }
      fs.mkdirSync(path.join(main, 'res/xml'), { recursive: true });
      fs.copyFileSync(
        path.join(__dirname, 'native/evade_score_paths.xml'),
        path.join(main, 'res/xml/evade_score_paths.xml'),
      );
      return next;
    },
  ]);
  return withXcodeProject(config, (next) => {
    for (const name of [
      'EvadeInput.m',
      'EvadeScoreCard.m',
      'EvadeScoreCard.swift',
      'EvadePurchaseAnalytics.m',
      'EvadePurchaseAnalytics.swift',
    ]) {
      addNativeSource(next, name);
    }
    return next;
  });
};

function addNativeSource(next, name) {
  const file = `${next.modRequest.projectName}/${name}`;
  fs.copyFileSync(
    path.join(__dirname, 'native', name),
    path.join(next.modRequest.platformProjectRoot, file),
  );
  if (!next.modResults.hasFile(file)) {
    next.modResults.addSourceFile(
      file,
      { target: next.modResults.getFirstTarget().uuid },
      next.modResults.findPBXGroupKey({ name: 'evade' }),
    );
  }
}

function addScoreProvider(next) {
  const app = next.modResults.manifest.application[0];
  app.provider ??= [];
  const name = 'com.liorpolak.evade.EvadeScoreProvider';
  if (!app.provider.some((provider) => provider.$['android:name'] === name)) {
    app.provider.push({
      $: {
        'android:name': name,
        'android:authorities': `\${applicationId}.scorecard`,
        'android:exported': 'false',
        'android:grantUriPermissions': 'true',
      },
      'meta-data': [
        {
          $: {
            'android:name': 'android.support.FILE_PROVIDER_PATHS',
            'android:resource': '@xml/evade_score_paths',
          },
        },
      ],
    });
  }
  return next;
}
