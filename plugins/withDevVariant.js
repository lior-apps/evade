/**
 * Debug/dev side-by-side install: .dev bundle/application id, "(Dev)" name, DEV icon.
 * Release configuration is left unchanged.
 */
const {
  withXcodeProject,
  withDangerousMod,
  withAppBuildGradle,
  IOSConfig,
} = require('expo/config-plugins');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const RELEASE_ID = 'com.liorpolak.evade';
const DEV_ID = `${RELEASE_ID}.dev`;
const DEV_NAME = 'Evade (Dev)';
const GOOGLE_PHASE = '[Dev] GoogleService-Info';
const GOOGLE_SCRIPT = `set -e
DEST="\${TARGET_BUILD_DIR}/\${UNLOCALIZED_RESOURCES_FOLDER_PATH}/GoogleService-Info.plist"
if [ "\${CONFIGURATION}" = "Debug" ] && [ -f "\${SRCROOT}/Evade/GoogleService-Info-Dev.plist" ]; then
  cp "\${SRCROOT}/Evade/GoogleService-Info-Dev.plist" "$DEST"
  echo "Bundled GoogleService-Info-Dev.plist"
fi
`;

function withDevVariant(config) {
  config = withIosDevSettings(config);
  config = withIosDevAssets(config);
  config = withAndroidDevGradle(config);
  config = withAndroidDevResources(config);
  return config;
}

function configName(entry, key, commentById) {
  return entry.name || commentById[key] || '';
}

function patchDebugBundle(bs) {
  const bundle = bs.PRODUCT_BUNDLE_IDENTIFIER;
  if (!bundle || typeof bundle !== 'string') return;
  if (!bundle.startsWith(RELEASE_ID) || bundle.startsWith(DEV_ID)) return;
  if (bundle === RELEASE_ID) {
    bs.PRODUCT_BUNDLE_IDENTIFIER = DEV_ID;
    bs.ASSETCATALOG_COMPILER_APPICON_NAME = 'AppIcon-Dev';
    bs.APP_DISPLAY_NAME = DEV_NAME;
    return;
  }
  bs.PRODUCT_BUNDLE_IDENTIFIER = bundle.replace(RELEASE_ID, DEV_ID);
}

function ensureReleaseDisplayName(bs, name) {
  if (name === 'Release' && bs.PRODUCT_BUNDLE_IDENTIFIER === RELEASE_ID && !bs.APP_DISPLAY_NAME) {
    bs.APP_DISPLAY_NAME = 'Evade';
  }
}

function addGoogleServicePhase(project) {
  const nativeTarget = project.getFirstTarget();
  if (!nativeTarget?.uuid) return;
  const phases = project.hash.project.objects.PBXShellScriptBuildPhase || {};
  const exists = Object.values(phases).some(
    (p) => typeof p === 'object' && p.name === GOOGLE_PHASE,
  );
  if (exists) return;
  project.addBuildPhase([], 'PBXShellScriptBuildPhase', GOOGLE_PHASE, nativeTarget.uuid, {
    shellPath: '/bin/sh',
    shellScript: GOOGLE_SCRIPT,
  });
}

function collectComments(configs) {
  const commentById = {};
  for (const key of Object.keys(configs)) {
    if (typeof configs[key] !== 'string') continue;
    const m = /^(.+)_comment$/.exec(key);
    if (m) commentById[m[1]] = configs[key];
  }
  return commentById;
}

function applyDevBuildSettings(configs) {
  const commentById = collectComments(configs);
  for (const key of Object.keys(configs)) {
    const entry = configs[key];
    if (typeof entry !== 'object' || !entry.buildSettings) continue;
    const name = configName(entry, key, commentById);
    if (name === 'Debug') patchDebugBundle(entry.buildSettings);
    ensureReleaseDisplayName(entry.buildSettings, name);
  }
}

function withIosDevSettings(config) {
  return withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    applyDevBuildSettings(project.pbxXCBuildConfigurationSection());
    addGoogleServicePhase(project);
    return cfg;
  });
}

function writeAppIconDev(assetsDir, iconSrc) {
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.copyFileSync(iconSrc, path.join(assetsDir, 'App-Icon-1024x1024@1x.png'));
  fs.writeFileSync(
    path.join(assetsDir, 'Contents.json'),
    `${JSON.stringify(
      {
        images: [
          {
            filename: 'App-Icon-1024x1024@1x.png',
            idiom: 'universal',
            platform: 'ios',
            size: '1024x1024',
          },
        ],
        info: { version: 1, author: 'expo' },
      },
      null,
      2,
    )}\n`,
  );
}

function withIosDevAssets(config) {
  return withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const projectName = IOSConfig.XcodeUtils.getProjectName(cfg.modRequest.projectRoot);
      const appDir = path.join(cfg.modRequest.platformProjectRoot, projectName);
      writeAppIconDev(
        path.join(appDir, 'Images.xcassets', 'AppIcon-Dev.appiconset'),
        path.join(cfg.modRequest.projectRoot, 'assets', 'icon-dev.png'),
      );

      const infoPlist = path.join(appDir, 'Info.plist');
      if (fs.existsSync(infoPlist)) {
        let plist = fs.readFileSync(infoPlist, 'utf8');
        plist = plist.replace(
          /<key>CFBundleDisplayName<\/key>\s*<string>.*?<\/string>/,
          '<key>CFBundleDisplayName</key>\n    <string>$(APP_DISPLAY_NAME)</string>',
        );
        fs.writeFileSync(infoPlist, plist);
      }

      const devPlist = path.join(
        cfg.modRequest.projectRoot,
        'src',
        'firebase',
        'GoogleService-Info-Dev.plist',
      );
      if (fs.existsSync(devPlist)) {
        fs.copyFileSync(devPlist, path.join(appDir, 'GoogleService-Info-Dev.plist'));
      }
      return cfg;
    },
  ]);
}

function withAndroidDevGradle(config) {
  return withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (contents.includes('applicationIdSuffix ".dev"')) return cfg;
    contents = contents.replace(
      /buildTypes\s*\{\s*debug\s*\{/,
      `buildTypes {
        debug {
            applicationIdSuffix ".dev"
            versionNameSuffix "-dev"`,
    );
    cfg.modResults.contents = contents;
    return cfg;
  });
}

function writeDebugMipmaps(debugRes, projectRoot) {
  const densities = {
    'mipmap-mdpi': 48,
    'mipmap-hdpi': 72,
    'mipmap-xhdpi': 96,
    'mipmap-xxhdpi': 144,
    'mipmap-xxxhdpi': 192,
  };
  const iconSrc = path.join(projectRoot, 'assets', 'icon-dev.png');
  const fgSrc = path.join(projectRoot, 'assets', 'adaptive-icon-dev.png');
  for (const [folder, px] of Object.entries(densities)) {
    const dir = path.join(debugRes, folder);
    fs.mkdirSync(dir, { recursive: true });
    const size = `${px}x${px}`;
    execFileSync('magick', [iconSrc, '-resize', size, path.join(dir, 'ic_launcher.png')], {
      stdio: 'pipe',
    });
    execFileSync('magick', [iconSrc, '-resize', size, path.join(dir, 'ic_launcher_round.png')], {
      stdio: 'pipe',
    });
    execFileSync('magick', [fgSrc, '-resize', size, path.join(dir, 'ic_launcher_foreground.png')], {
      stdio: 'pipe',
    });
  }
}

function withAndroidDevResources(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const debugRes = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'debug', 'res');
      fs.mkdirSync(path.join(debugRes, 'values'), { recursive: true });
      fs.writeFileSync(
        path.join(debugRes, 'values', 'strings.xml'),
        `<resources>\n  <string name="app_name">${DEV_NAME}</string>\n</resources>\n`,
      );
      writeDebugMipmaps(debugRes, cfg.modRequest.projectRoot);
      return cfg;
    },
  ]);
}

module.exports = withDevVariant;
