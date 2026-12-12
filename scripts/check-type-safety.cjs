const { execFileSync } = require('node:child_process');
const { readFileSync, existsSync } = require('node:fs');
const ts = require('typescript');

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
  encoding: 'utf8',
})
  .trim()
  .split('\n')
  .filter((file) => /\.(?:[cm]?[jt]sx?)$/.test(file) && existsSync(file));
const findings = [];
for (const file of files) checkFile(file);
if (findings.length > 0) {
  process.stderr.write(`${findings.join('\n')}\n`);
  process.exitCode = 1;
}

function checkFile(file) {
  const text = readFileSync(file, 'utf8');
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const report = (node, message) => {
    const position = source.getLineAndCharacterOfPosition(node.getStart(source));
    findings.push(`${file}:${position.line + 1}: ${message}`);
  };
  const visit = (node) => {
    if (node.kind === ts.SyntaxKind.AnyKeyword) report(node, 'Use a concrete type or unknown.');
    if (ts.isNonNullExpression(node)) report(node, 'Check the value before using it.');
    if (ts.isTypeAssertionExpression(node)) report(node, 'Type casts are forbidden.');
    if (ts.isAsExpression(node) && node.type.getText(source) !== 'const') {
      report(node, 'Only const assertions are allowed.');
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  checkComments(file, text);
}

function checkComments(file, text) {
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    false,
    ts.LanguageVariant.Standard,
    text,
  );
  for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
    if (
      token !== ts.SyntaxKind.SingleLineCommentTrivia &&
      token !== ts.SyntaxKind.MultiLineCommentTrivia
    )
      continue;
    const comment = scanner.getTokenText();
    if (
      /(?:@ts-ignore|@ts-expect-error|eslint-disable|biome-ignore)\b/.test(comment) &&
      !/:\s*\S.{9}/.test(comment)
    ) {
      findings.push(`${file}: suppression requires a specific reason after a colon.`);
    }
  }
}
