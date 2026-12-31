import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renameTokens } from '../scripts/zerone-token-renames.mjs';
import { auditUI } from '../scripts/zerone-ui.mjs';

const source = 'src/custom';
test('large palettes get one summary per file with all distinct locations retained', async () => {
  const css = ':root { --a:#abc; --b:#aabbcc;\n --c: #123; --d: #456; --e: #789; --f: hsl(42 30% 50%); }';
  const { findings } = await auditUI(new Map([['src/styles.css', css]]), source);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].locations.length, 5);
  assert.equal(findings[0].locations[4].line, 2);
  assert.match(findings[0].locations[4].message, /--f uses hsl/);
});
for (const edition of ['2.0', '2.0-lite']) {
  const sheet = readFileSync(
    new URL('../editions/' + edition + '/zerone-tokens.css', import.meta.url),
    'utf8',
  );
  const check = (css, renames = []) =>
    auditUI(new Map([['src/app.css', css]]), source, renameTokens(sheet, renames), renames);

  test(
    edition + ' diagnoses duplicate palettes, redundant wrappers and matching Light/Dark aliases',
    async () => {
      const css = `:root[data-theme] {
  --color-primary-700: #006b5f;
  --color-primary-600: #008272;
  --color-primary-alpha-30: #006b5f4d;
  --paper: var(--bg-surface-primary);
  --custom: #12ef12;
}
.button {color: #121214; border: 1px solid var(--color-grey-100); background: rgb(255 255 255)}
:root[data-theme="dark"] { background-color: #202124; }
@media (prefers-color-scheme: dark) { .night { color: var(--color-grey-100) } }`;
      const { findings } = await check(css);
      assert.equal(findings.length, 8);
      assert.equal(findings[0].code, 'ui-duplicate-palette');
      assert.equal(findings[0].severity, 'warning');
      assert.equal(findings[0].line, 2);
      assert.equal(findings[1].code, 'ui-token-wrapper');
      assert.match(findings[1].message, /--paper.*--bg-surface-primary/);
      assert.equal(findings[2].code, 'ui-hardcoded-color');
      assert.match(findings[3].message, /Light matches var\(--text-base-primary\)/);
      assert.equal(findings[4].code, 'ui-color-alias');
      assert.match(findings[4].message, /--border-base-primary/);
      assert.match(findings[5].message, /--bg-surface-primary/);
      assert.match(findings[6].message, /Dark matches var\(--bg-surface-primary\)/);
      assert.match(findings[7].message, /Dark matches var\(--text-base-primary\)/);
    },
  );

  test(edition + ' keeps chained project names and skips missing or pruned aliases', async () => {
    const renames = [
      [
        ['--color-primary', '--color-ocean'],
        ['--text-brand', '--copy-link'],
      ],
      [
        ['--color-ocean', '--swatch'],
        ['--copy-link-primary', '--body-action'],
      ],
    ];
    const { findings } = await check(':root{--swatch-700:#112233;} a {color: var(--swatch-700);}', renames);
    assert.equal(findings.length, 2);
    assert.match(findings[0].message, /--swatch/);
    assert.match(findings[1].message, /--body-action/);
    assert.doesNotMatch(findings[1].message, /--text-brand/);
    const pruned = await auditUI(
      new Map([['site.css', 'a {color:#5D72DB}']]),
      source,
      ':root{--color-primary-700:#5D72DB}',
    );
    assert.equal(pruned.findings.length, 1);
    assert.doesNotMatch(pruned.findings[0].message, /var\(/);
  });

  test(edition + ' catches misplaced UI color groups once, across files and local scopes', async () => {
    const files = new Map([
      [
        'src/theme.css',
        `:root {
        --signal: #ff641e;
        --ocean: #071d31;
        --color-secondary-700: #abc;
        --color-secondary-alpha-20: #aabbcc33;
        --color-tertiary-600: var(--color-primary-600);
      }
      .page { --color-primary-700: #006b5f; --color-primary-600: #008272; }`,
      ],
      [
        'src/App.tsx',
        'const btn = <button style={{ color: "var(--signal)", background: "var(--ocean)" }} />',
      ],
    ]);
    const { findings } = await auditUI(files, source, sheet);
    assert.deepEqual(
      findings.map((f) => f.code),
      [
        'ui-brand-palette',
        'ui-brand-palette',
        'ui-brand-palette',
        'ui-brand-palette',
        'ui-duplicate-palette',
      ],
    );
    assert.deepEqual(
      findings.map((f) => f.line),
      [2, 3, 4, 6, 8],
    );
    assert.ok(findings.every((f) => f.file === 'src/theme.css' && f.severity === 'warning'));
  });

  test(edition + ' detects Alias overrides in CSS and static JS/TS, including chained renames', async () => {
    const renames = [[['--text-brand', '--copy-brand']], [['--copy-brand-primary', '--copy-action']]];
    const files = new Map([
      [
        'src/theme.css',
        `:root[data-theme="dark"] {
        --copy-action: var(--color-primary-300);
        --icon-brand-primary: var(--color-primary-300);
      }`,
      ],
      [
        'src/App.tsx',
        `const field = <input style={{ '--brand-primary': theme.brand, '--color-primary-500': '#abc' } as React.CSSProperties} />`,
      ],
      [
        'src/theme.ts',
        `const dark = { '--bg-surface-primary': 'var(--color-grey-900)' } as const
        document.documentElement.style.setProperty('--copy-action', '#123456')`,
      ],
      ['src/custom/zerone-tokens.css', renameTokens(sheet, renames)],
    ]);
    const { findings } = await auditUI(files, source, renameTokens(sheet, renames), renames);
    assert.deepEqual(
      findings.map((f) => f.code),
      [
        'ui-alias-override',
        'ui-alias-override',
        'ui-alias-override',
        'ui-duplicate-palette',
        'ui-alias-override',
        'ui-alias-override',
      ],
    );
    assert.ok(findings.every((f) => f.severity === 'warning' && f.message.includes('zerone-tokens.css')));
    assert.match(findings[0].message, /--copy-action/);
    assert.equal(findings.at(-1).line, 2);
  });

  test(edition + ' distinguishes artwork and data marks from UI and honors palette identity', async () => {
    const files = new Map([
      [
        'src/theme.css',
        `:root { --cyan: #abc; --chart-series-3: #369; }
        .chart .bar { background-color: var(--cyan); }
        .chart .line { stroke: #121214 }
        .illustration { fill: #fff; }
        .logo path { fill: #f00 }
        .overlay::backdrop { background: var(--color-black-alpha-60) }
        .duration { background: var(--color-black-alpha-60) }
        .data { color: var(--color-red-700) }
        .sample { color: var(--color-secondary-700); }
        .chart button { color: #121214 }
        .error { color: var(--color-red-700) }`,
      ],
      [
        'src/App.tsx',
        `const mark = <svg><path style={{ fill: '#fff' }} /></svg>
        const ui = <span className="icon" style={{ color: '#121214' }}/>;`,
      ],
    ]);
    const css = sheet + '\n:root { --color-secondary-700: #5D72DB; }';
    const { findings } = await auditUI(files, source, css);
    assert.equal(findings.length, 3);
    assert.match(findings[0].message, /--text-base-primary.*other theme differs/);
    assert.match(findings[1].message, /--text-status-error-primary/);
    assert.match(findings[2].message, /--icon-base-primary/);
  });

  test(
    edition + ' keeps intentional layouts, fallback colors, strings and URLs out of findings',
    async () => {
      const css = `
      /* color: red; --paper:var(--bg-surface-primary); */
      :root { --card: var(--bg-surface-primary); --space: var(--space-gap-20) }
      :root[data-theme="dark"] { --card: var(--bg-surface-secondary); }
      @media (max-width: 480px) { :root { --space: var(--space-gap-16) } }
      [data-zerone-custom] .hero { color: #efefef; }
      #abc { --local:var(--text-base-primary); color: var(--text-base-primary, rgb(44 44 44)); }
      a { content: "#fff"; background: url("icon.svg#aaa"); border-color: inherit; }
      svg { fill:currentColor; stroke: url(#aaa); }
    `;
      const project = new Map([
        ['src/style.css', css],
        ['src/custom/Button.css', 'a {color:red}'],
        ['src/global.min.css', 'a {color:blue}'],
        ['src/App.tsx', 'const a = <div data-zerone-custom style={{color:"#eee"}}/>'],
      ]);
      const result = await auditUI(project, source, sheet);
      assert.deepEqual(result, { scanned: 2, skipped: 0, findings: [] });
    },
  );
}

test('reports actionable JSX and CSS location once per file, role and color', async () => {
  const result = await auditUI(
    new Map([
      ['src/site.css', '.a{background:linear-gradient(#cde,#cde);color:green}.b {background:#cde}'],
      [
        'src/App.tsx',
        'const a = <a style={{\n backgroundColor: "#cde", color: x, boxShadow:"0 1px 2px rgba(1,2,3,.2)"}}/>',
      ],
      ['src/invalid.css', 'a {color:'],
    ]),
    source,
  );
  assert.equal(result.scanned, 2);
  assert.equal(result.skipped, 1);
  assert.equal(result.findings.filter((f) => f.code === 'ui-css-parse').length, 1);
  const css = result.findings.filter((f) => f.file === 'src/site.css');
  assert.equal(css.length, 2);
  const jsx = result.findings.filter((f) => f.file === 'src/App.tsx');
  assert.equal(jsx.length, 2);
  assert.equal(jsx[0].line, 2);
  assert.match(jsx[0].message, /background-color uses #cde/);
  assert.match(jsx[1].message, /box-shadow uses rgba\(/);
});
