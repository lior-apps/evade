.PHONY: lint test check e2e-android e2e-ios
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
