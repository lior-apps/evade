#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
simulator="${IOS_SIMULATOR_ID:-3128BF16-55D6-4BFD-A564-6ED60A2D0466}"
xcrun simctl bootstatus "$simulator" -b
xcodebuild -workspace ios/Evade.xcworkspace -scheme Evade -configuration Release \
  -sdk iphonesimulator -destination "platform=iOS Simulator,id=$simulator" \
  -derivedDataPath build/maestro-ios -jobs 4 IPHONEOS_DEPLOYMENT_TARGET=15.1 \
  ONLY_ACTIVE_ARCH=YES CODE_SIGNING_ALLOWED=NO build > build/maestro-ios-build.log 2>&1
xcrun simctl install "$simulator" build/maestro-ios/Build/Products/Release-iphonesimulator/Evade.app
mkdir -p store/screenshots/en-US
maestro --device "$simulator" test \
  -e APP_ID="${APP_ID:-com.liorpolak.evade}" \
  --test-output-dir build/maestro-ios-results .maestro/
node scripts/collect-e2e-screenshots.cjs build/maestro-ios-results store/screenshots/en-US
