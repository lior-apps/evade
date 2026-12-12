// Android counterpart of iOS UserDefaults launch overrides. No settings UI.
const { withMainApplication, withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');

module.exports = function withAndroidLaunchFlags(config) {
  config = withMainApplication(config, (next) => {
    const marker = 'PackageList(this).packages.apply {';
    if (!next.modResults.contents.includes('add(EvadeLaunchFlagsPackage())')) {
      if (!next.modResults.contents.includes(marker)) throw new Error('Missing Expo package list');
      next.modResults.contents = next.modResults.contents.replace(
        marker,
        `${marker}\n              add(EvadeLaunchFlagsPackage())`,
      );
    }
    return next;
  });
  return withDangerousMod(config, [
    'android',
    (next) => {
      const pkg = next.android.package;
      const dir = path.join(
        next.modRequest.platformProjectRoot,
        'app/src/main/java',
        ...pkg.split('.'),
      );
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'EvadeLaunchFlagsPackage.kt'),
        `package ${pkg}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.uimanager.ViewManager

class EvadeLaunchFlagsModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "EvadeLaunchFlags"
  override fun getConstants(): Map<String, Any> {
    val extras = reactApplicationContext.currentActivity?.intent?.extras ?: return emptyMap()
    return extras.keySet().filter { it == "uitest" || it == "account_fixture" || it.startsWith("rc.") }
      .mapNotNull { key -> extras.get(key)?.let { key to it } }.toMap()
  }
}
class EvadeLaunchFlagsPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(EvadeLaunchFlagsModule(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
`,
      );
      return next;
    },
  ]);
};
