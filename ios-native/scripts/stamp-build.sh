#!/bin/sh
set -eu
commit=dev
date=dev
if [ "${CONFIGURATION}" = Release ]; then
  commit=$(git -C "$SRCROOT/.." rev-parse --short HEAD)
  date=$(date -u +%Y-%m-%d)
fi
resources="${TARGET_BUILD_DIR}/${UNLOCALIZED_RESOURCES_FOLDER_PATH}"
mkdir -p "$resources"
printf '{"commit":"%s","date":"%s"}\n' "$commit" "$date" > "$resources/BuildIdentity.json"
