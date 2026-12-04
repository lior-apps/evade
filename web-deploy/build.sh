#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
npx expo export --platform web
printf '%s\n' "export { default } from '../web-deploy/worker.mjs';" > dist/_worker.js
