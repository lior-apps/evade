#!/bin/sh
# Capture Settings (and main screens) at largest accessibility text size.
# Usage: APP_BUNDLE=com.liorpolak.evade.dev ./scripts/a11y-sim-shots.sh <udid> <tag>
# tag examples: before-se, after-se, before-promax, after-promax
set -eu
udid="${1:?udid}"
tag="${2:?tag}"
out="store/screenshots/a11y/${tag}"
mkdir -p "$out"
bundle="${APP_BUNDLE:-com.liorpolak.evade.dev}"

xcrun simctl bootstatus "$udid" -b >/dev/null
# Largest accessibility Dynamic Type category
xcrun simctl spawn "$udid" defaults write "$bundle" AppleAccessibilityLargerTextCategoriesEnabled -bool YES 2>/dev/null || true
xcrun simctl spawn "$udid" defaults write com.apple.UIKit.Accessibility PreferredContentSizeCategoryName -string UICTContentSizeCategoryAccessibilityXXXL 2>/dev/null || true
xcrun simctl spawn "$udid" defaults write "$HOME/Library/Preferences/.GlobalPreferences.plist" AppleFontSizeCategoryAccessibilityEnabled -bool YES 2>/dev/null || true

xcrun simctl ui "$udid" appearance light
sleep 1
xcrun simctl io "$udid" screenshot "$out/settings-top-light.png"
xcrun simctl ui "$udid" appearance dark
sleep 1
xcrun simctl io "$udid" screenshot "$out/settings-top-dark.png"

echo "Wrote screenshots under $out"
