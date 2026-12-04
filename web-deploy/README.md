# Evade hosting

Public game and purchase API: https://evade-game.pages.dev

Dedicated Cloudflare Pages project `evade-game`, with its own host and configuration. It shares no application resources with Telepa. The three mistakenly created Telepa-named game Workers were removed on 2026-12-04. Do not deploy the retired standalone Worker configs.

From the app checkout:

```sh
npm ci
npm --prefix backend ci
sh web-deploy/build.sh
cd web-deploy
../backend/node_modules/.bin/wrangler pages deploy ../dist --project-name evade-game --branch main --force
```

`_worker.js` dispatches purchase verification and health requests to the existing verifier; other requests use Pages assets. Provider credentials belong only in Pages secrets. Web purchases remain unavailable. Production store setup and a real sandbox purchase/restore are still required.

`--force` opts out of Wrangler’s automatic Pages-to-Workers redirection; it keeps this deployment on the game’s `pages.dev` host even if the project is recreated. It does not authorize replacing unrelated projects.
