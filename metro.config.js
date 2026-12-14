const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('wasm');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Zustand's ESM middleware has import.meta; use its published CommonJS entry in Metro scripts.
  if (moduleName === 'zustand/middleware') {
    return { type: 'sourceFile', filePath: require.resolve('zustand/middleware') };
  }
  // Kit main resolves to index.js → core.native.js → @lior-apps/app-kit-native Turbo
  // Module bindings that are not generated in this tree. Expo still ships; use the
  // pure-JS browser entry (same surface, no UniFFI / wasm-pack step).
  if (moduleName === '@lior-apps/app-kit') {
    return {
      type: 'sourceFile',
      filePath: path.join(__dirname, 'app-machine/app-kit/js/index.web.js'),
    };
  }
  return context.resolveRequest(context, moduleName, platform);
};
module.exports = config;
