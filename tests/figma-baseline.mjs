import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tokenSheet } from '../scripts/zerone-prune.mjs';

// Fixtures come from the approved Figma collections, never from Source CSS.
// Figma numbers are in px. Alias names must match even when colors coincide.
function binding(value) {
  const alias = /^var\(\s*(--[\w-]+)\s*[,)]/.exec(value);
  if (alias) return alias[1];
  if (value.endsWith('rem')) return Number(value.slice(0, -3)) * 16;
  if (/^-?[\d.]+(?:px)?$/.test(value)) return parseFloat(value);
  return value.startsWith('#') ? value.toLowerCase() : value;
}

export function verifyFigmaTokens(edition) {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  const { light, darkOverrides } = JSON.parse(read('./fixtures/figma-' + edition + '.json'));
  const css = read('../editions/' + edition + '/zerone-tokens.css');
  const { declarations } = tokenSheet(css);
  const dark = { ...light, ...darkOverrides };
  const modes = [
    [[':root'], light],
    [[':root[data-theme="dark"]'], dark],
    [['@media (prefers-color-scheme: dark)', ':root:not([data-theme])'], dark],
  ];
  const base = {};
  for (const [selectors, expected] of modes) {
    const actual = selectors.length === 1 && selectors[0] === ':root' ? base : { ...base };
    const rows = declarations.filter(d => d.block.key === JSON.stringify(selectors));
    assert.ok(rows.length, edition + ' missing ' + selectors.join(' '));
    for (const { name, value } of rows) actual[name] = binding(value);
    for (const name of new Set([...Object.keys(expected), ...Object.keys(actual)])) {
      assert.equal(actual[name], expected[name], [edition, selectors.join(' '), name].join(' '));
    }
  }
  return Object.keys(light).length;
}
