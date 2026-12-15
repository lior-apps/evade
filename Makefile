.PHONY: lint test check e2e-android e2e-ios dev-ios dev-android
.DEFAULT_GOAL := lint
.PHONY: kit dupes bundle core-fmt core-lint core-test core-check
kit:
	git submodule update --init -- app-machine
dupes: kit
	# Report-only: zero clones is the target, but jscpd must not block make check.
	-@set -e; root=$$(mktemp -d); trap 'rm -f "$$root"/*; rmdir "$$root"' EXIT; \
	ln -s "$(CURDIR)" "$$root/evade"; \
	for app in "$${APPS_ROOT:-$$HOME/Web/apps}"/*; do \
		[ -d "$$app" ] && [ "$${app##*/}" != evade ] || continue; \
		ln -s "$$app" "$$root/"; \
	done; \
	APP=evade APPS_ROOT="$$root" zsh app-machine/app-kit/lint/dupes.zsh
bundle: kit
	npx expo export --platform ios --platform android
lint test dev-ios dev-android e2e-ios e2e-android: kit
lint:
	@# An icon set without an image builds, but App Store processing rejects the upload (90713, CFBundleIconName).
	@python3 -c "import json,subprocess,sys; bad=[p for p in subprocess.run(['git','ls-files','*.appiconset/Contents.json'],capture_output=True,text=True,check=True).stdout.split() if not any(i.get('filename') for i in json.load(open(p))['images'])]; sys.exit('Icon set without an image: '+' '.join(bad) if bad else 0)"
	npm run lint
	npm run typecheck
	npm run knip
test:
	node scripts/stamp-build-info.cjs
	npm test
check: lint test dupes
e2e-android:
	sh scripts/e2e-android.sh
e2e-ios:
	sh scripts/e2e-ios.sh

# Rust core + native iOS shell (contract: ~/Web/apps/app-machine/CROSS_PLATFORM.md).
CORE := core
LIB := evade_core
IOS_DIR := ios-native
IOS_GEN := $(IOS_DIR)/Generated
IOS_FW := $(IOS_DIR)/Frameworks/EvadeCore.xcframework
XCODE_FLAGS := -jobs 4 -derivedDataPath build -clonedSourcePackagesDirPath build/SourcePackages -scmProvider system -allowProvisioningUpdates
export CARGO_BUILD_JOBS := 4

UDID := $(shell make -C "$(CURDIR)/app-machine" sim APP=evade 2>/dev/null | tail -1)

.PHONY: core-fmt core-lint core-test core-check core-ios ios-project lint-swift build-ios test-ios
core-fmt core-lint core-test core-check core-ios ios-project lint-swift build-ios test-ios: kit
core-fmt:
	cargo fmt --manifest-path $(CORE)/Cargo.toml
core-lint:
	cargo fmt --manifest-path $(CORE)/Cargo.toml --check
	cargo clippy --manifest-path $(CORE)/Cargo.toml --all-targets -- -D warnings
core-test:
	cargo test --manifest-path $(CORE)/Cargo.toml
core-check: core-lint core-test
	cargo deny --manifest-path $(CORE)/Cargo.toml check

# Static libraries for device and Apple-silicon simulator; Swift bindings for evade_core only (AppKitCore ships app_kit).
core-ios:
	cargo build --manifest-path $(CORE)/Cargo.toml --release --lib --target aarch64-apple-ios
	cargo build --manifest-path $(CORE)/Cargo.toml --release --lib --target aarch64-apple-ios-sim
	cargo build --manifest-path $(CORE)/Cargo.toml --release --features bindgen --lib
	rm -rf $(IOS_GEN) $(IOS_FW) $(CORE)/target/swift-headers
	cd $(CORE) && cargo run --release --features bindgen --bin uniffi-bindgen -- \
		generate --crate $(LIB) --no-format --library target/release/lib$(LIB).dylib --language swift --out-dir $(abspath $(IOS_GEN))
	perl -pi -e 'print "import AppKitCore\n" if $$. == 1' $(IOS_GEN)/$(LIB).swift
	mkdir -p $(CORE)/target/swift-headers
	mv $(IOS_GEN)/*.h $(CORE)/target/swift-headers/
	for m in $(IOS_GEN)/*.modulemap; do cat "$$m"; echo; done > $(CORE)/target/swift-headers/module.modulemap
	rm $(IOS_GEN)/*.modulemap
	xcodebuild -create-xcframework \
		-library $(CORE)/target/aarch64-apple-ios/release/lib$(LIB).a -headers $(CORE)/target/swift-headers \
		-library $(CORE)/target/aarch64-apple-ios-sim/release/lib$(LIB).a -headers $(CORE)/target/swift-headers \
		-output $(IOS_FW)

ios-project: core-ios
	cd $(IOS_DIR) && xcodegen generate

lint-swift:
	swiftformat --config $(IOS_DIR)/.swiftformat --lint $(IOS_DIR)/App $(IOS_DIR)/Tests $(IOS_DIR)/UITests
	swiftlint lint --strict --config $(IOS_DIR)/.swiftlint.yml $(IOS_DIR)

# Compile-only for the iOS Simulator SDK. Does not boot a simulator.
build-ios: ios-project
	cd $(IOS_DIR) && nice xcodebuild build -project Evade.xcodeproj -scheme Evade \
		-sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
		CODE_SIGNING_ALLOWED=NO $(XCODE_FLAGS)

# Unit + UI tests on the shared Evade simulator from app-machine `make sim APP=evade`.
test-ios: ios-project
	@test -n "$(UDID)" || { echo "No shared evade simulator UDID"; exit 1; }
	rm -rf $(IOS_DIR)/build/Test.xcresult
	xcrun simctl boot $(UDID) 2>/dev/null || true
	xcrun simctl uninstall $(UDID) com.liorpolak.evade 2>/dev/null || true
	cd $(IOS_DIR) && nice xcodebuild test -project Evade.xcodeproj -scheme Evade \
		-destination "id=$(UDID)" $(XCODE_FLAGS) \
		-parallel-testing-enabled NO -test-timeouts-enabled YES \
		-default-test-execution-time-allowance 120 -maximum-test-execution-time-allowance 300 \
		-resultBundlePath build/Test.xcresult

# Every PrivacyInfo.xcprivacy in the built app (ours and the SDKs'): no tracking=true without domains.
.PHONY: privacy-ios ipa aab store-shots-ios
privacy-ios: build-ios
	python3 scripts/check-privacy-manifests.py \
		$(IOS_DIR)/build/Build/Products/Debug-iphonesimulator/Evade.app

# Release archive + export; fail if sample AdMob units ship in the IPA.
# Optional ASC API key for headless provisioning: ASC_KEY_PATH ASC_KEY_ID ASC_ISSUER_ID
ipa: ios-project
	@grep -qE '^RC_IOS_KEY = appl_' $(IOS_DIR)/App/Config/Google.xcconfig \
		|| { echo "RC_IOS_KEY (appl_...) missing in Google.xcconfig"; exit 1; }
	cd $(IOS_DIR) && nice xcodebuild archive -project Evade.xcodeproj -scheme Evade \
		-configuration Release -destination generic/platform=iOS \
		-archivePath build/Evade.xcarchive $(XCODE_FLAGS) $(ASC_AUTH) \
		DEVELOPMENT_TEAM=KQU2J94F2F CODE_SIGN_STYLE=Automatic -quiet
	cd $(IOS_DIR) && nice xcodebuild -exportArchive -archivePath build/Evade.xcarchive \
		-exportPath build/export -exportOptionsPlist ../store/ios-ExportOptions.plist \
		-jobs 4 -allowProvisioningUpdates $(ASC_AUTH) -quiet
	python3 scripts/check-privacy-manifests.py $(IOS_DIR)/build/export/Evade.ipa
	@! unzip -l $(IOS_DIR)/build/export/Evade.ipa | grep -q '3940256099942544' \
		|| { echo "Sample AdMob unit id found in Release IPA"; exit 1; }
	@echo "IPA OK: $(IOS_DIR)/build/export/Evade.ipa"

## Android (native Compose shell; Expo `android/` stays untouched) ---------------------------------

ANDROID_DIR := android-native
ANDROID_JNI := $(ANDROID_DIR)/app/src/main/jniLibs
ANDROID_GEN := $(ANDROID_DIR)/app/src/main/uniffi
export ANDROID_NDK_HOME ?= $(HOME)/Library/Android/sdk/ndk/30.0.16248370
export ANDROID_SERIAL ?= $(shell adb devices 2>/dev/null | awk 'NR>1 && $$2=="device" && $$1 ~ /^emulator/ {print $$1; exit}')
JAVA_HOME_ANDROID := $(shell echo $${JAVA_HOME:-/opt/homebrew/opt/openjdk@21})
# Env assignment must precede `nice`; otherwise nice treats JAVA_HOME=… as the command.
GRADLE = cd $(ANDROID_DIR) && JAVA_HOME=$(JAVA_HOME_ANDROID) nice ./gradlew --console=plain --max-workers=4
GOOGLE_SERVICES := $(HOME)/Web/apps/app-machine/google/evade/google-services.json

.PHONY: core-android android-firebase lint-kotlin test-android assemble-android-debug e2e-android-native

core-android: kit
	cd $(CORE) && cargo ndk -t arm64-v8a -t x86_64 -o $(abspath $(ANDROID_JNI)) build --release --lib
	cargo build --manifest-path $(CORE)/Cargo.toml --release --features bindgen --lib
	rm -rf $(ANDROID_GEN)
	cd $(CORE) && cargo run --release --features bindgen --bin uniffi-bindgen -- \
		generate --crate $(LIB) --no-format --library target/release/lib$(LIB).dylib --language kotlin --out-dir $(abspath $(ANDROID_GEN))

android-firebase: kit
	@if [ -f $(GOOGLE_SERVICES) ]; then cp $(GOOGLE_SERVICES) $(ANDROID_DIR)/app/google-services.json; \
	else echo "No $(GOOGLE_SERVICES): building without Firebase"; fi

lint-kotlin: android-firebase core-android
	cd $(ANDROID_DIR) && ktlint "app/src/**/*.kt" "!app/src/main/uniffi/**" "*.kts" "app/*.kts"
	cd $(ANDROID_DIR) && detekt --input app/src --excludes "**/uniffi/**" --config detekt.yml --build-upon-default-config --all-rules
	$(GRADLE) lintDebug

test-android: android-firebase core-android
	$(GRADLE) testDebugUnitTest

assemble-android-debug: android-firebase core-android
	$(GRADLE) assembleDebug

# Signed upload AAB (signing/keystore.properties gitignored).
aab: android-firebase core-android
	@test -f signing/keystore.properties || { echo "signing/keystore.properties missing"; exit 1; }
	@grep -qE '^revenuecatAndroidKey=goog_' $(ANDROID_DIR)/gradle.properties \
		|| { echo "revenuecatAndroidKey (goog_...) missing"; exit 1; }
	$(GRADLE) bundleRelease
	@ls -l $(ANDROID_DIR)/app/build/outputs/bundle/release/app-release.aab

# Maestro on an attached emulator (create/boot via scripts/android-emulator.sh when needed).
e2e-android-native: android-firebase core-android
	@test -n "$(ANDROID_SERIAL)" || { echo "No idle Android emulator attached — skip Maestro"; exit 0; }
	$(GRADLE) installDebug
	rm -rf $(ANDROID_DIR)/build/maestro
	maestro --device $(ANDROID_SERIAL) test -e APP_ID=com.liorpolak.evade -e PLATFORM=android \
		--exclude-tags as-installed \
		--test-output-dir $(ANDROID_DIR)/build/maestro .maestro

# iPhone 6.9" + iPad 13" store screenshots from the real Debug build (no upload).
store-shots-ios: ios-project
	@test -n "$(UDID)" || { echo "No shared evade simulator UDID"; exit 1; }
	sh scripts/store-shots-ios.sh "$(UDID)"

# Side-by-side Debug install (bundle/application id ends in .dev).
# Optional ASC API key for headless provisioning (defaults match heyfitt / heatcheck).
ASC_KEY_PATH ?= $(wildcard $(HOME)/Web/apps/AuthKey_8H24ZL2C5Q.p8)
ASC_KEY_ID ?= 8H24ZL2C5Q
ASC_ISSUER_ID ?= 90d2307d-d6aa-42cf-b719-8f5c4909b586
ASC_AUTH = $(if $(ASC_KEY_PATH),-authenticationKeyPath $(ASC_KEY_PATH) -authenticationKeyID $(ASC_KEY_ID) -authenticationKeyIssuerID $(ASC_ISSUER_ID),)

dev-ios:
	@test -d ios || npx expo prebuild --platform ios --no-install
	cd ios && xcodebuild -workspace Evade.xcworkspace -scheme Evade -configuration Debug \
		-destination 'generic/platform=iOS' -allowProvisioningUpdates $(ASC_AUTH) \
		DEVELOPMENT_TEAM=KQU2J94F2F CODE_SIGN_STYLE=Automatic build
	@APP=$$(ls -d ~/Library/Developer/Xcode/DerivedData/Evade-*/Build/Products/Debug-iphoneos/Evade.app 2>/dev/null | head -1); \
	DEVICE=$$(xcrun devicectl list devices 2>/dev/null | awk '/iPhone/{print $$NF; exit}'); \
	if [ -z "$$DEVICE" ] || [ -z "$$APP" ]; then echo "Built Debug; no iPhone connected — skip install"; exit 0; fi; \
	xcrun devicectl device install app --device "$$DEVICE" "$$APP"

dev-android:
	@test -d android || npx expo prebuild --platform android --no-install
	cd android && ./gradlew installDebug
