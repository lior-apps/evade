APP := evade
SCHEME := Evade
.DEFAULT_GOAL := check
# Emulators only: Evade's Maestro run never takes the shared phone.
export ANDROID_SERIAL ?= $(shell adb devices 2>/dev/null | awk 'NR>1 && $$2=="device" && $$1 ~ /^emulator/ {print $$1; exit}')
XCODE_TEST_FLAGS = -parallel-testing-enabled NO -test-timeouts-enabled YES -default-test-execution-time-allowance 120 -maximum-test-execution-time-allowance 300 $(XCODE_AUTH)

include app-machine/app.mk

.PHONY: ipa-ads-check store-shots-ios dev-ios dev-android
# Run after `make ipa`: no sample AdMob unit may ship in the Release IPA.
ipa-ads-check:
	@! unzip -l $(IOS_DIR)/build/export/$(SCHEME).ipa | grep -q '3940256099942544' \
		|| { echo "Sample AdMob unit id found in Release IPA"; exit 1; }

# iPhone 6.9" + iPad 13" store screenshots from the real Debug build (no upload).
store-shots-ios: ios-project
	@test -n "$(UDID)" || { echo "No shared evade simulator UDID"; exit 1; }
	sh scripts/store-shots-ios.sh "$(UDID)"

# Debug installs use the registered com.liorpolak.evade identifier.
DEVICE_UDID ?= $(shell xcrun devicectl list devices | awk '/iPhone/{print $$NF; exit}')
dev-ios: ios-project
	cd $(IOS_DIR) && xcodebuild -project $(SCHEME).xcodeproj -scheme $(SCHEME) -configuration Debug \
		-destination 'generic/platform=iOS' $(XCODE_FLAGS) $(XCODE_AUTH) build
	xcrun devicectl device install app --device "$(DEVICE_UDID)" $(IOS_DIR)/build/Build/Products/Debug-iphoneos/$(SCHEME).app
dev-android: android-firebase core-android
	( $(GRADLE) installDebug )
