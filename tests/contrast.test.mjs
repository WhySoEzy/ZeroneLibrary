import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkContrast, contrastRatio } from '../scripts/zerone-contrast.mjs';
import { tokenSheet } from '../scripts/zerone-prune.mjs';
import { customizeTheme } from '../scripts/zerone-theme.mjs';
import { renameTokens } from '../scripts/zerone-token-renames.mjs';

test('contrast measures opaque pairs and flags unresolved or translucent foregrounds', () => {
  assert.equal(contrastRatio('#FFFFFF', '#000000ff'), 21);
  assert.equal(contrastRatio('#ffffff', '#ffffff'), 1);
  assert.equal(contrastRatio('#00000080', '#ffffff'), null);
  const sheet = tokenSheet(':root { --bg-surface-primary: #fff; --text-base-primary: var(--loop); --loop: var(--text-base-primary); }');
  assert.ok(checkContrast(sheet).every(pair => pair.status === 'unverified'));
});

for (const edition of ['2.0', '2.0-lite']) {
  const css = readFileSync(new URL('../editions/' + edition + '/zerone-tokens.css', import.meta.url), 'utf8');

  test(edition + ' inverse solid button follows the original Figma text and icon roles', () => {
    const button = readFileSync(new URL('../editions/' + edition + '/Button.css', import.meta.url), 'utf8');
    const inverse = button.split('[data-tone="brand"][data-inverse][data-variant="solid"]) {')[1]?.split('}')[0];
    assert.ok(inverse);
    for (const role of ['text', 'icon']) {
      const alias = '--' + role + '-brand-primary';
      const component = '--component-button-brandinverse-solid-' + role;
      assert.ok(css.includes(alias + ': var(--brand-primary);'));
      assert.ok(inverse.includes('--zr-button-' + role + ': var(' + (edition === '2.0' ? component : alias) + ');'));
      if (edition === '2.0') assert.ok(css.includes(component + ': var(' + alias + ');'));
    }
  });

  test(edition + ' reports original palette contrast without changing design defaults', () => {
    const results = checkContrast(tokenSheet(css));
    assert.equal(results.length, 24);
    assert.ok(results.every(pair => pair.status !== 'unverified'));
    assert.ok(results.filter(pair => pair.role === 'body').every(pair => pair.status === 'pass'));
    assert.ok(results.some(pair => pair.role === 'solid button' && pair.status === 'review'));
    assert.deepEqual(results.filter(pair => pair.role === 'solid button').map(pair => pair.mode), ['light', 'dark', 'system-dark']);
  });

  test(edition + ' follows renamed roles in both dark scopes and preserves hand-written bindings', () => {
    const renames = [[['--color-primary', '--color-academy'], ['--text-brand', '--text-accent']]];
    const renamed = renameTokens(css, renames);
    const theme = customizeTheme(renamed, { color: '#006B5F', renames });
    const roles = source => tokenSheet(source).declarations.filter(d => !d.name.startsWith('--color-'))
      .map(d => [d.block.key, d.name, d.value]);
    assert.deepEqual(roles(theme), roles(renamed));
    const pairs = checkContrast(tokenSheet(theme), renames);
    for (const mode of ['dark', 'system-dark']) {
      assert.ok(pairs.some(p => p.mode === mode && p.role === 'brand text' && p.status === 'review'));
      assert.ok(pairs.some(p => p.mode === mode && p.role === 'inverse solid button' && p.status === 'pass'));
    }
    const manual = theme.replace('--text-accent-primary: var(--brand-primary);',
      '--text-accent-primary: var(--color-academy-300);');
    assert.notEqual(manual, theme);
    assert.deepEqual(roles(customizeTheme(manual, {color: '#112233', renames})), roles(manual));
  });
}
