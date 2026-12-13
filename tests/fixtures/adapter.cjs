const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const { compileFunction } = require('node:vm');

// Run the pinned adapter with real app-kit internals and mocked native peers.
exports.adapter = (name, peer) => {
  const filename = require.resolve(`@lior-apps/app-kit/${name}`);
  const local = createRequire(filename);
  const load = compileFunction(readFileSync(filename, 'utf8'), ['exports', 'require'], {
    filename,
  });
  const api = {};
  load(api, (id) => (id.startsWith('.') ? local(id) : peer(id)));
  return api;
};
