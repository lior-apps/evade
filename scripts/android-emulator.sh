#!/bin/sh
# Create (if needed) and boot the shared Evade phone emulator. Takes .android.lock.
set -eu
lock="$HOME/Web/apps/app-machine/.android.lock"
avd="${EVADE_AVD:-am-evade-phone}"
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export PATH="$sdk/cmdline-tools/latest/bin:$sdk/emulator:$sdk/platform-tools:$PATH"

until mkdir "$lock" 2>/dev/null; do
  echo "waiting for .android.lock"
  sleep 20
done
trap 'rmdir "$lock" 2>/dev/null || true' EXIT

if ! emulator -list-avds 2>/dev/null | grep -qx "$avd"; then
  echo "Creating AVD $avd"
  # Prefer a Google APIs system image already installed.
  package="$(sdkmanager --list_installed 2>/dev/null | awk '/system-images;android-[0-9]+;google_apis;arm64-v8a/{print $1; exit}')"
  if [ -z "$package" ]; then
    package="system-images;android-36;google_apis;arm64-v8a"
    yes | sdkmanager "$package" || true
  fi
  echo no | avdmanager create avd -n "$avd" -k "$package" -d pixel_7 --force
fi

# Reuse if already running.
serial="$(adb devices 2>/dev/null | awk 'NR>1 && $2=="device" && $1 ~ /^emulator/ {print $1; exit}')"
if [ -n "${serial:-}" ]; then
  echo "$serial"
  exit 0
fi

emulator -avd "$avd" -no-snapshot -no-boot-anim -gpu auto >/tmp/evade-emulator.log 2>&1 &
# Wait for a device.
for _ in $(seq 1 60); do
  serial="$(adb devices 2>/dev/null | awk 'NR>1 && $2=="device" && $1 ~ /^emulator/ {print $1; exit}')"
  if [ -n "${serial:-}" ]; then
    adb -s "$serial" wait-for-device
    adb -s "$serial" shell getprop sys.boot_completed 2>/dev/null | grep -q 1 && {
      echo "$serial"
      exit 0
    }
  fi
  sleep 5
done
echo "emulator failed to boot; see /tmp/evade-emulator.log" >&2
exit 1
