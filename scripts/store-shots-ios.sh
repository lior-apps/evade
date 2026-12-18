#!/bin/sh
# Capture App Store screenshots on the shared phone sim (6.9") and iPad 13" from a real build.
# Usage: scripts/store-shots-ios.sh <phone-udid>
set -eu
phone="${1:?phone udid}"
root="$(cd "$(dirname "$0")/.." && pwd)"
ios="$root/ios"
out_phone="$root/store/screenshots/en-US"
out_ipad="$root/store/screenshots/ipad-13"
mkdir -p "$out_phone" "$out_ipad"

ipad="$(make -C "$HOME/Web/apps/app-machine" sim APP=evade KIND=ipad 2>/dev/null | tail -1)"
test -n "$ipad"

build_and_install() {
  udid="$1"
  xcrun simctl boot "$udid" 2>/dev/null || true
  xcrun simctl bootstatus "$udid" -b >/dev/null
  cd "$ios"
  nice xcodebuild build -project Evade.xcodeproj -scheme Evade \
    -destination "id=$udid" \
    -jobs 4 -derivedDataPath build -clonedSourcePackagesDirPath build/SourcePackages -scmProvider system \
    -quiet
  app="$(find build/Build/Products -type d -name Evade.app | head -1)"
  test -n "$app" && test -d "$app" || { echo "Evade.app missing after build"; exit 1; }
  xcrun simctl uninstall "$udid" com.liorpolak.evade.dev 2>/dev/null || true
  xcrun simctl install "$udid" "$app"
  xcrun simctl launch "$udid" com.liorpolak.evade.dev -uitest -AppleLanguages "(en-US)" -AppleLocale en_US
  sleep 3
}

shot() {
  udid="$1"
  dest="$2"
  name="$3"
  xcrun simctl io "$udid" screenshot "$dest/$name"
}

build_and_install "$phone"
# Navigate with a short Maestro store-shots flow when available; else menu + a few screens.
if command -v maestro >/dev/null 2>&1; then
  rm -rf "$ios/build/maestro-shots"
  maestro --device "$phone" test -e APP_ID=com.liorpolak.evade.dev -e PLATFORM=ios \
    --test-output-dir "$ios/build/maestro-shots" "$root/.maestro/shots/store-shots.yaml" || true
  find "$ios/build/maestro-shots" -name '*.png' 2>/dev/null | head -6 | while read -r f; do
    cp "$f" "$out_phone/$(basename "$f")"
  done
fi
shot "$phone" "$out_phone" "iphone69-01-menu.png"
xcrun simctl terminate "$phone" com.liorpolak.evade.dev 2>/dev/null || true

build_and_install "$ipad"
shot "$ipad" "$out_ipad" "ipad13-01-menu.png"
xcrun simctl terminate "$ipad" com.liorpolak.evade.dev 2>/dev/null || true

echo "Store screenshots: $out_phone and $out_ipad (not uploaded)"
