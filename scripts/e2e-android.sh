#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
lock="$HOME/Web/apps/app-machine/.android.lock"
until mkdir "$lock" 2>/dev/null; do sleep 20; done
trap 'rmdir "$lock"' EXIT HUP INT TERM
maestro --device R9ZL50GXW9W test \
  -e APP_ID="${APP_ID:-com.liorpolak.evade}" \
  --test-output-dir build/maestro-android-results .maestro/
node scripts/collect-e2e-screenshots.cjs build/maestro-android-results store/screenshots/android
