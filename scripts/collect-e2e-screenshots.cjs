const { copyFileSync, mkdirSync, readdirSync, statSync } = require('node:fs');
const path = require('node:path');
const [results, destination] = process.argv.slice(2);
const run = readdirSync(results)
  .map((name) => path.join(results, name))
  .filter((name) => statSync(name).isDirectory())
  .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
if (!run) throw new Error('No Maestro result directory');
const screenshots = collect(run).filter((file) =>
  file.includes(`${path.sep}takeScreenshot${path.sep}`),
);
mkdirSync(destination, { recursive: true });
for (const name of ['01-menu', '02-play', '03-results', '04-settings']) {
  const source = screenshots.find((file) => path.basename(file) === `${name}.png`);
  if (!source) throw new Error(`Maestro did not capture ${name}`);
}
for (const source of screenshots) {
  copyFileSync(source, path.join(destination, path.basename(source)));
}

function collect(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? collect(file) : [file];
  });
}
