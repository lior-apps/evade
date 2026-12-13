// Adapted from MIT YesterdaysLemon/expo-ios-scene-lifecycle-plugin; see SCENE_PLUGIN_LICENSE.
// shortcut: SDK 54 needs this iOS 27 scene bridge; remove when upgrading to Expo SDK 58 scene support.
//
// Debug/dev-client needs the classic AppDelegate order (startReactNative → super) so
// expo-dev-launcher can autoSetupPrepare then autoSetupStart with a keyWindow.
// Release keeps UIScene-only startup in SceneDelegate (iOS 27 requirement).
const { withAppDelegate, withInfoPlist } = require('expo/config-plugins');

const sceneConfigurationMethod = `  public func application(
    _ application: UIApplication,
    configurationForConnecting connectingSceneSession: UISceneSession,
    options: UIScene.ConnectionOptions
  ) -> UISceneConfiguration {
    let configuration = UISceneConfiguration(name: "Default Configuration", sessionRole: connectingSceneSession.role)
    configuration.delegateClass = SceneDelegate.self
    return configuration
  }
`;

const debugStartupBlock = `#if DEBUG
    // expo-dev-launcher: startReactNative before super (autoSetupPrepare), keyWindow during super (autoSetupStart).
    // Release creates the scene window in SceneDelegate instead.
    window = UIWindow(frame: UIScreen.main.bounds)
    window?.makeKeyAndVisible()
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
#endif`;

const adoptDevWindow = `      // A frame-only window is invisible under UIScene: adopt it into this scene or launch is black.
      appDelegate.window?.windowScene = windowScene
      appDelegate.window?.makeKeyAndVisible()
`;

const sceneDelegateClass = `class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else {
      return
    }

    guard let appDelegate = UIApplication.shared.delegate as? AppDelegate,
      let factory = appDelegate.reactNativeFactory else {
      return
    }

#if DEBUG
    // Dev client already started React Native in AppDelegate.didFinishLaunching.
    if appDelegate.window != nil {
${adoptDevWindow}      window = appDelegate.window
      if !connectionOptions.urlContexts.isEmpty {
        self.scene(scene, openURLContexts: connectionOptions.urlContexts)
      }
      return
    }
#endif

    let nextWindow = UIWindow(windowScene: windowScene)
    window = nextWindow
    appDelegate.window = nextWindow

    factory.startReactNative(
      withModuleName: "main",
      in: nextWindow,
      launchOptions: connectionOptions.urlContexts.first.map { [UIApplication.LaunchOptionsKey.url: $0.url] })

    if !connectionOptions.urlContexts.isEmpty {
      self.scene(scene, openURLContexts: connectionOptions.urlContexts)
    }
  }

  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    guard let urlContext = URLContexts.first,
      let appDelegate = UIApplication.shared.delegate as? AppDelegate else {
      return
    }

    var options: [UIApplication.OpenURLOptionsKey: Any] = [
      .openInPlace: urlContext.options.openInPlace,
    ]

    if let sourceApplication = urlContext.options.sourceApplication {
      options[.sourceApplication] = sourceApplication
    }

    if let annotation = urlContext.options.annotation {
      options[.annotation] = annotation
    }

    _ = appDelegate.application(UIApplication.shared, open: urlContext.url, options: options)
  }
}
`;

function addInfoPlistSceneManifest(config) {
  return withInfoPlist(config, (nextConfig) => {
    nextConfig.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    };

    return nextConfig;
  });
}

function ensureDebugDevLauncherStartup(contents) {
  if (contents.includes('expo-dev-launcher: startReactNative before super')) {
    return contents;
  }

  // Already scene-patched (Firebase kept, startReactNative removed from AppDelegate).
  const firebaseOnlyPattern =
    /(#if os\(iOS\) \|\| os\(tvOS\)\n)([\s\S]*?FirebaseApp\.configure\(\)\n(?:\/\/ @generated end[^\n]*\n)?)(#endif)/;

  if (
    firebaseOnlyPattern.test(contents) &&
    !contents.includes('window = UIWindow(frame: UIScreen.main.bounds)')
  ) {
    return contents.replace(firebaseOnlyPattern, `$1$2${debugStartupBlock}\n$3`);
  }

  return contents;
}

function ensureSceneDelegateDebugGuard(contents) {
  if (contents.includes('Dev client already started React Native')) {
    return contents;
  }

  const insertAfterFactoryGuard =
    /guard let appDelegate = UIApplication\.shared\.delegate as\? AppDelegate,\n\s*let factory = appDelegate\.reactNativeFactory else \{\n\s*return\n\s*\}\n\n\s*let nextWindow = UIWindow\(windowScene: windowScene\)/;

  if (!insertAfterFactoryGuard.test(contents)) {
    return contents;
  }

  return contents.replace(
    insertAfterFactoryGuard,
    `guard let appDelegate = UIApplication.shared.delegate as? AppDelegate,
      let factory = appDelegate.reactNativeFactory else {
      return
    }

#if DEBUG
    // Dev client already started React Native in AppDelegate.didFinishLaunching.
    if appDelegate.window != nil {
${adoptDevWindow}      window = appDelegate.window
      if !connectionOptions.urlContexts.isEmpty {
        self.scene(scene, openURLContexts: connectionOptions.urlContexts)
      }
      return
    }
#endif

    let nextWindow = UIWindow(windowScene: windowScene)`,
  );
}

// Scene patches from before the black-screen fix kept the dev window off the scene.
function ensureDevWindowAdopted(contents) {
  if (contents.includes('appDelegate.window?.windowScene = windowScene')) return contents;
  return contents.replace(
    '      window = appDelegate.window\n',
    `${adoptDevWindow}      window = appDelegate.window\n`,
  );
}

function patchAppDelegate(contents) {
  if (contents.includes('class SceneDelegate: UIResponder, UIWindowSceneDelegate')) {
    let next = contents.replace(
      'launchOptions: nil)',
      'launchOptions: connectionOptions.urlContexts.first.map { [UIApplication.LaunchOptionsKey.url: $0.url] })',
    );
    next = ensureDebugDevLauncherStartup(next);
    next = ensureSceneDelegateDebugGuard(next);
    return ensureDevWindowAdopted(next);
  }

  let nextContents = contents;

  const startupBlockPattern =
    /#if os\(iOS\) \|\| os\(tvOS\)\n\s*window = UIWindow\(frame: UIScreen\.main\.bounds\)\n([\s\S]*?)\s*factory\.startReactNative\(\n\s*withModuleName: "main",\n\s*in: window,\n\s*launchOptions: launchOptions\)\n#endif/;

  if (!startupBlockPattern.test(nextContents)) {
    throw new Error(
      'Could not find the Expo AppDelegate React Native startup block to patch for UIScene lifecycle.',
    );
  }

  nextContents = nextContents.replace(
    startupBlockPattern,
    `#if os(iOS) || os(tvOS)
$1
${debugStartupBlock}
#endif`,
  );

  if (!nextContents.includes('configurationForConnecting connectingSceneSession')) {
    const linkingMarker = '\n  // Linking API';

    if (!nextContents.includes(linkingMarker)) {
      throw new Error(
        'Could not find the AppDelegate linking section to insert the UIScene configuration method.',
      );
    }

    nextContents = nextContents.replace(
      linkingMarker,
      `\n${sceneConfigurationMethod}\n  // Linking API`,
    );
  }

  const reactNativeDelegateMarker = '\nclass ReactNativeDelegate: ExpoReactNativeFactoryDelegate';

  if (!nextContents.includes(reactNativeDelegateMarker)) {
    throw new Error('Could not find ReactNativeDelegate to insert SceneDelegate.');
  }

  return nextContents.replace(
    reactNativeDelegateMarker,
    `\n${sceneDelegateClass}${reactNativeDelegateMarker}`,
  );
}

function addAppDelegateSceneLifecycle(config) {
  return withAppDelegate(config, (nextConfig) => {
    if (nextConfig.modResults.language !== 'swift') {
      throw new Error(
        `Cannot apply iOS scene lifecycle plugin to ${nextConfig.modResults.language} AppDelegate. Swift is required.`,
      );
    }

    nextConfig.modResults.contents = patchAppDelegate(nextConfig.modResults.contents);
    return nextConfig;
  });
}

module.exports = function withIosSceneLifecycle(config) {
  return addAppDelegateSceneLifecycle(addInfoPlistSceneManifest(config));
};
