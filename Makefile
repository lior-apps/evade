APP := evade
SCHEME := Evade
SWIFT_FORMAT_PATHS = ios/App ios/Tests
.DEFAULT_GOAL := check
# Emulators only: Evade's Maestro run never takes the shared phone.
export ANDROID_SERIAL ?= $(shell adb devices 2>/dev/null | awk 'NR>1 && $$2=="device" && $$1 ~ /^emulator/ {print $$1; exit}')
XCODE_TEST_FLAGS = -parallel-testing-enabled NO -test-timeouts-enabled YES -default-test-execution-time-allowance 120 -maximum-test-execution-time-allowance 300 $(XCODE_AUTH)

SHOT_DIR = build/maestro-shots/$(ANDROID_SERIAL)
# app.mk's default e2e-android branch is an empty `then ;`, a shell syntax error; supplying the command skips it.
E2E_ANDROID_CMD = ( $(GRADLE) installDebug ) && rm -rf $(ANDROID_DIR)/build/maestro && \
	maestro --device $(ANDROID_SERIAL) test -e APP_ID=$(E2E_APP_ID) -e PLATFORM=android \
	--test-output-dir $(ANDROID_DIR)/build/maestro .maestro

include app-machine/app.mk

.PHONY: store-shots-ios dev-ios dev-android require-firebase uninstall-evade
# iOS Debug builds install as com.liorpolak.evade.dev beside the store app; Android debug keeps com.liorpolak.evade.
IOS_DEBUG_ID = $(BUNDLE_ID).dev
e2e-ios-run: E2E_APP_ID = $(IOS_DEBUG_ID)
# A release must not ship without Firebase.
require-firebase:
	@test -f android/app/google-services.json || { echo "android/app/google-services.json missing: release would ship without Firebase"; exit 1; }
apk aab: require-firebase

# Fresh install for every XCTest run.
uninstall-evade:
	@if [ -n "$(UDID)" ]; then xcrun simctl uninstall "$(UDID)" $(IOS_DEBUG_ID) 2>/dev/null || true; fi
test-ios-run: uninstall-evade

# iPhone 6.9" + iPad 13" store screenshots from the real Debug build (no upload).
store-shots-ios: ios-project
	@u="$(UDID)"; [ -n "$$u" ] || u=$$($(MAKE) -s -C app-machine sim APP=evade 2>/dev/null | tail -1); \
	test -n "$$u" || { echo "No shared evade simulator UDID"; exit 1; }; \
	sh scripts/store-shots-ios.sh "$$u"

# Debug installs as com.liorpolak.evade.dev, beside the App Store build.
DEVICE_UDID ?= $(shell xcrun devicectl list devices | awk '/iPhone/{print $$NF; exit}')
dev-ios: ios-project
	cd $(IOS_DIR) && xcodebuild -project $(SCHEME).xcodeproj -scheme $(SCHEME) -configuration Debug \
		-destination 'generic/platform=iOS' $(XCODE_FLAGS) $(XCODE_AUTH) build
	xcrun devicectl device install app --device "$(DEVICE_UDID)" $(IOS_DIR)/build/Build/Products/Debug-iphoneos/$(SCHEME).app
dev-android: android-firebase core-android
	( $(GRADLE) installDebug )
