.PHONY: lint test check e2e-android e2e-ios dev-ios dev-android
lint:
	npm run lint
	npm run typecheck
	npm run knip
test:
	npm test
check: lint test
e2e-android:
	sh scripts/e2e-android.sh
e2e-ios:
	sh scripts/e2e-ios.sh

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
