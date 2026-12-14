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

# Rust core (contract: ~/Web/apps/app-machine/CROSS_PLATFORM.md). Native shells come in later slices.
core-fmt core-lint core-test core-check: kit
core-fmt:
	cargo fmt --manifest-path core/Cargo.toml
core-lint:
	cargo fmt --manifest-path core/Cargo.toml --check
	cargo clippy --manifest-path core/Cargo.toml --all-targets -- -D warnings
core-test:
	cargo test --manifest-path core/Cargo.toml
core-check: core-lint core-test
	cargo deny --manifest-path core/Cargo.toml check

# Side-by-side Debug install (bundle/application id ends in .dev).
# Optional ASC API key for headless provisioning:
#   ASC_KEY_PATH ASC_KEY_ID ASC_ISSUER_ID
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
