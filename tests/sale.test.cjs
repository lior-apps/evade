const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
const exportsForTest = {};
vm.runInNewContext(
  ts.transpileModule(readFileSync('src/config/sale.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText,
  { exports: exportsForTest, require },
);
const flags = {
  sale_label: 'Winter sale',
  sale_percent: 33,
  sale_ends: '2027-01-31',
  sale_product: 'removeads',
};
const badge = (changes, date) =>
  exportsForTest.saleBadge({ ...flags, ...changes }, 'removeads', new Date(date));
test('sale label is required', () =>
  assert.equal(badge({ sale_label: ' ' }, '2027-01-01T12:00:00'), null));
test('sale appears before the end and throughout the last local day', () => {
  for (const date of ['2026-12-11T12:00:00', '2027-01-31T23:59:59'])
    assert.equal(badge({}, date), 'Winter sale: 33% off until January 31');
});
test('sale disappears the next day', () => assert.equal(badge({}, '2027-02-01T00:00:00'), null));
test('sale rejects bad dates and impossible calendar dates', () => {
  for (const sale_ends of ['', 'bad', '2027-02-30', '2027-01-31extra'])
    assert.equal(badge({ sale_ends }, '2027-01-01T12:00:00'), null);
});
test('sale only appears on its product with a positive discount', () => {
  for (const changes of [{ sale_product: 'yearly' }, { sale_percent: 0 }, { sale_percent: 100 }])
    assert.equal(badge(changes, '2027-01-01T12:00:00'), null);
});
