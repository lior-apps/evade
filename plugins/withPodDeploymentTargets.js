const { withPodfile } = require('expo/config-plugins');

// Xcode 27 rejects old resource-bundle targets; match RevenueCat's documented CocoaPods fix.
const deploymentTargets = `    project_settings = installer.pods_project.build_configurations.first.build_settings
    %w[IPHONEOS_DEPLOYMENT_TARGET TVOS_DEPLOYMENT_TARGET WATCHOS_DEPLOYMENT_TARGET MACOSX_DEPLOYMENT_TARGET].each do |setting|
      app_minimum = project_settings[setting]
      next if app_minimum.nil?
      installer.pods_project.targets.each do |target|
        target.build_configurations.each do |config|
          pod_minimum = config.build_settings[setting]
          next if pod_minimum.nil? || Gem::Version.new(pod_minimum) >= Gem::Version.new(app_minimum)
          config.build_settings.delete(setting)
        end
      end
    end
`;
module.exports = function withPodDeploymentTargets(config) {
  return withPodfile(config, (next) => {
    if (next.modResults.contents.includes('project_settings = installer.pods_project')) return next;
    const marker = '    )\n  end\nend';
    if (!next.modResults.contents.includes(marker))
      throw new Error('Missing CocoaPods post_install');
    next.modResults.contents = next.modResults.contents.replace(
      marker,
      `    )\n${deploymentTargets}  end\nend`,
    );
    return next;
  });
};
