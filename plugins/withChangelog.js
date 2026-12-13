const fs = require('node:fs');
const path = require('node:path');
const { IOSConfig, withDangerousMod, withXcodeProject } = require('expo/config-plugins');

module.exports = function withChangelog(config) {
  config = withXcodeProject(config, (next) => {
    const project = next.modResults;
    IOSConfig.XcodeUtils.ensureGroupRecursively(project, 'Resources');
    IOSConfig.XcodeUtils.addResourceFileToGroup({
      filepath: '../assets/ios/changelog.json',
      groupName: 'Resources',
      project,
      isBuildFile: true,
    });
    return next;
  });
  return withDangerousMod(config, [
    'android',
    (next) => {
      const { projectRoot, platformProjectRoot } = next.modRequest;
      const assets = path.join(platformProjectRoot, 'app/src/main/assets');
      fs.mkdirSync(assets, { recursive: true });
      fs.copyFileSync(
        path.join(projectRoot, 'assets/android/changelog.json'),
        path.join(assets, 'changelog.json'),
      );
      return next;
    },
  ]);
};
