import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { tokenSheet } from '../scripts/zerone-prune.mjs';

const cli = fileURLToPath(new URL('../scripts/zerone.mjs', import.meta.url));
const swatches = [
  50,
  100,
  200,
  300,
  400,
  500,
  600,
  700,
  800,
  900,
  950,
  'alpha-10',
  'alpha-20',
  'alpha-30',
  'alpha-40',
  'alpha-50',
];
const teal = [
  'ebfaf5',
  'd3f4e8',
  'a7ebd5',
  '7fddc3',
  '56c7ad',
  '259e88',
  '008272',
  '006b5f',
  '00554b',
  '00473e',
  '00312b',
  '0082721a',
  '00827233',
  '0082724d',
  '00827266',
  '00827280',
];

for (const edition of ['2.0', '2.0-lite']) {
  test(
    edition +
      ' keeps a single complete custom Global palette through a normal source update',
    async (t) => {
      const project = await mkdtemp(join(tmpdir(), 'zr-palette-'));
      t.after(() => rm(project, { recursive: true, force: true }));
      await writeFile(
        join(project, 'package.json'),
        JSON.stringify({ dependencies: { 'lucide-react': '1.96.0' } }),
      );
      function run(...args) {
        const r = spawnSync(process.execPath, [cli, ...args], {
          cwd: project,
          encoding: 'utf8',
        });
        assert.equal(r.status, 0, r.stderr);
        return r.stdout;
      }
      run(
        'add',
        'button',
        'accordion',
        'chart',
        'modal',
        'date-picker',
        'combo-field',
        'sidebar',
        '--path',
        'src/ui',
        '--edition',
        edition,
        '--yes',
      );
      const folder = join(project, 'src/ui');
      const path = join(folder, 'zerone-tokens.css');
      const base = await readFile(path, 'utf8');
      const { byName } = tokenSheet(base);
      const names = swatches.map((s) => '--color-primary-' + s);
      assert.deepEqual(
        [...byName.keys()]
          .filter((key) => key.startsWith('--color-primary-'))
          .sort(),
        [...names].sort(),
      );
      let css = base;
      for (const [i, name] of names.entries()) {
        const entries = byName.get(name);
        assert.equal(entries.length, 1);
        assert.deepEqual(entries[0].block.selectors, [':root']);
        css = css.replace(
          name + ': ' + entries[0].value + ';',
          name + ': #' + teal[i] + ';',
        );
      }
      const custom = tokenSheet(css);
      for (const [i, name] of names.entries())
        assert.equal(custom.byName.get(name)[0].value, '#' + teal[i]);
      assert.deepEqual(
        custom.byName.get('--brand-primary').map((x) => x.value),
        [
          'var(--color-primary-700)',
          'var(--color-primary-600)',
          'var(--color-primary-600)',
        ],
      );
      await writeFile(path, css);
      const output = run('update', '--all', '--yes');
      assert.match(output, /Skip .*zerone-tokens.css/);
      assert.equal(await readFile(path, 'utf8'), css);
      for (const file of [
        'ZeroneLabels.tsx',
        'FloatingLayer.tsx',
        'Accordion.tsx',
        'Chart.tsx',
      ]) {
        assert.deepEqual(
          await readFile(join(folder, file)),
          await readFile(
            new URL('../editions/' + edition + '/' + file, import.meta.url),
          ),
        );
      }
    },
  );
}
