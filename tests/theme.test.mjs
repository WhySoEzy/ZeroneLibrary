import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { customizeTheme } from '../scripts/zerone-theme.mjs';
import { renameTokens } from '../scripts/zerone-token-renames.mjs';
import { tokenSheet, withoutTokens } from '../scripts/zerone-prune.mjs';

const custom = { color: '#006b5f', font: 'Be Vietnam Pro' };
// Pinned to the custom palette contract shared with Dev (including alpha rounding).
const expected = {
  50: '#E8F2F1',
  100: '#D1E4E2',
  200: '#A8CDC9',
  300: '#82B6B1',
  400: '#599F97',
  500: '#2E867C',
  600: '#1A7A6F',
  700: '#006B5F',
  800: '#005E54',
  900: '#005148',
  950: '#00463E',
  'alpha-10': '#006B5F1A',
  'alpha-20': '#006B5F33',
  'alpha-30': '#006B5F4D',
  'alpha-40': '#006B5F66',
  'alpha-50': '#006B5F80',
};

for (const edition of ['2.0', '2.0-lite']) {
  const css = await readFile(
    new URL('../editions/' + edition + '/zerone-tokens.css', import.meta.url),
    'utf8',
  );
  test(edition + ' declares the shared family first, before the primary palette', () => {
    const { declarations, byName } = tokenSheet(css);
    assert.deepEqual(declarations.slice(0, 2).map(({ name }) => name), [
      '--font-family',
      '--color-primary-50',
    ]);
    assert.equal(byName.get('--font-family').length, 1);
    for (const role of ['display', 'heading', 'body']) {
      assert.equal(byName.get('--font-type-' + role)[0].value, 'var(--font-family)');
    }
  });

  test(
    edition + ' sets 16 brand colors and the existing family without rewriting aliases or surrounding CSS',
    () => {
      const themed = customizeTheme(css, custom);
      const { byName } = tokenSheet(themed);
      assert.equal(byName.get('--font-family')[0].value, '"Be Vietnam Pro"');
      for (const [key, value] of Object.entries(expected)) {
        assert.equal(byName.get('--color-primary-' + key)[0].value, value);
      }
      assert.deepEqual(
        byName.get('--brand-primary').map((d) => d.value),
        ['var(--color-primary-700)', 'var(--color-primary-600)', 'var(--color-primary-600)'],
      );
      const rest = (s) => s.replace(/--(?:color-primary-[\w-]+|font-family): [^;]+;/g, '');
      assert.equal(rest(themed), rest(css));
      assert.equal(customizeTheme(themed, custom), themed);
      assert.equal(
        customizeTheme(customizeTheme(css, { color: custom.color }), { font: custom.font }),
        themed,
      );
      assert.equal(customizeTheme(css, { font: 'Inter' }), css);
      assert.equal(customizeTheme(css, { color: 'aBc' }), customizeTheme(css, { color: '#AABBCC' }));
    },
  );

  test(edition + ' respects ordered palette, individual shade, alias and font renames', () => {
    const renames = [
      [
        ['--color-primary', '--color-academy'],
        ['--brand-primary', '--brand-main'],
        ['--font', '--type'],
      ],
      [
        ['--color-academy', '--color-ocean'],
        ['--type-family', '--type-base'],
      ],
      [['--color-ocean-700', '--color-ocean-anchor']],
    ];
    const project = renameTokens(css, renames);
    assert.equal(
      customizeTheme(project, { ...custom, renames }),
      renameTokens(customizeTheme(css, custom), renames),
    );
    const pruned = withoutTokens(tokenSheet(project), new Set(['--color-ocean-100']));
    assert.throws(() => customizeTheme(pruned, { ...custom, renames }), /token group add color\/ocean/);
    assert.match(customizeTheme(pruned, { font: 'Geist', renames }), /--type-base: Geist/);
    assert.throws(
      () => customizeTheme(withoutTokens(tokenSheet(css), new Set(['--font-family'])), custom),
      /token group add font/,
    );
  });

  test(edition + ' inserts optional Global palettes in order and edits renamed stops in place', () => {
    const secondary = { palette: 'secondary', color: custom.color };
    const tertiary = { palette: 'tertiary', color: '#ffc107' };
    const original = css.replace(/\r?\n/g, '\r\n');
    const withThird = customizeTheme(original, tertiary);
    assert.doesNotMatch(withThird, /--color-secondary-/);
    const both = customizeTheme(withThird, secondary);
    assert.equal(both, customizeTheme(customizeTheme(original, secondary), tertiary));
    assert.equal(both, customizeTheme(both, secondary));
    assert.doesNotMatch(both, /(?<!\r)\n/);
    const { byName } = tokenSheet(both);
    const offset = original.indexOf('  /* Global / Color / grey */');
    assert.ok(offset > 0);
    assert.equal(both.slice(0, offset), original.slice(0, offset));
    assert.equal(both.slice(both.indexOf('  /* Global / Color / grey */')), original.slice(offset));
    assert.equal(byName.size, tokenSheet(original).byName.size + 32);
    assert.equal(byName.get('--color-tertiary-700')[0].value, '#FFC107');
    for (const [key, value] of Object.entries(expected)) {
      const stops = byName.get('--color-secondary-' + key);
      assert.equal(stops.length, 1);
      assert.equal(stops[0].value, value);
      assert.deepEqual(stops[0].block.selectors, [':root']);
    }
    const renames = [
      [['--color', '--ink']],
      [['--ink-secondary', '--ink-accent']],
      [['--ink-accent-700', '--ink-accent-base']],
    ];
    const recolored = { ...secondary, color: '#369', font: custom.font };
    assert.equal(
      customizeTheme(renameTokens(both, renames), { ...recolored, renames }),
      renameTokens(customizeTheme(both, recolored), renames),
    );
  });

  test(edition + ' rejects incomplete groups and collisions with previously renamed tokens', () => {
    const options = { color: '#abc', palette: 'secondary' };
    const incomplete = css.replace(':root {', ':root { --color-secondary-700: #ccc;');
    assert.throws(() => customizeTheme(incomplete, options), /Incomplete Color\/secondary/);
    for (const from of ['--color-primary', '--color-green', '--color-grey']) {
      const renames = [[[from, '--color-secondary']]];
      assert.throws(() => customizeTheme(renameTokens(css, renames), { ...options, renames }), /collide/);
    }
    assert.throws(() => customizeTheme(css, { ...options, palette: 'grey' }), /--palette/);
    assert.throws(() => customizeTheme(css, { palette: 'secondary', font: 'Inter' }), /requires --color/);
  });
}

test('theme set preserves formatting, comments, flags and scoped overrides', () => {
  const project =
    '/* --font-family: Decoy */\r\n:root{--font-family : /* test */ Inter /* keep */ !important}\r\n.dark{--font-family:Dark}';
  assert.equal(
    customizeTheme(project, { font: 'Hanken Grotesk' }),
    project.replace('Inter', '"Hanken Grotesk"'),
  );
  assert.equal(
    customizeTheme(':root{--font-family:Inter;}', { font: 'Noto Sans JP' }),
    ':root{--font-family:"Noto Sans JP";}',
  );
  assert.throws(
    () => customizeTheme(project + ':root{--font-family:Custom}', { font: 'Geist' }),
    /Multiple :root/,
  );
});

test('theme set rejects empty or ambiguous inputs and CSS injection', () => {
  const css = ':root{--font-family:Inter;}';
  assert.throws(() => customizeTheme(css), /--color, --font/);
  for (const color of ['#00', '#000000ff', 'blue', 'red; color: red', '', null]) {
    assert.throws(() => customizeTheme(css, { color }), /hex color/);
  }
  for (const font of ['', '    ', null, 'A;--var:123', 'A"}', 'var(--name)', 'A,B', 'A\nB', 'A\\B']) {
    assert.throws(() => customizeTheme(css, { font }), /one font family/);
  }
});
