const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('wasm');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Zustand's ESM middleware has import.meta; use its published CommonJS entry in Metro scripts.
  if (moduleName === 'zustand/middleware') {
    return { type: 'sourceFile', filePath: require.resolve('zustand/middleware') };
  }
  return context.resolveRequest(context, moduleName, platform);
};
module.exports = config;
