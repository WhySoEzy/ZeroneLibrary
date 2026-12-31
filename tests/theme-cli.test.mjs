import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, writeFile, readFile, rm, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recordBase, readBase } from '../scripts/zerone-merge.mjs';
import { tokenSheet } from '../scripts/zerone-prune.mjs';

const cli = fileURLToPath(new URL('../scripts/zerone.mjs', import.meta.url));
async function app(t, edition) {
  const cwd = await mkdtemp(join(tmpdir(), 'zerone-theme-review-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const manifest = join(cwd, '.zerone/install.json');
  const path = join(cwd, 'src/ui/zerone-tokens.css');
  const read = () => readFile(path, 'utf8');
  await writeFile(
    join(cwd, 'package.json'),
    JSON.stringify({ devDependencies: { 'lucide-react': '1.96.0' } }),
  );
  function run(args, status = 0, input = '') {
    const r = spawnSync(process.execPath, [cli, ...args], {
      cwd,
      input,
      encoding: 'utf8',
      timeout: 30000,
      env: { ...process.env, CODEX_HOME: join(cwd, 'no-home') },
    });
    assert.equal(r.status, status, args.join(' ') + ' ' + (r.stderr || r.stdout).slice(0, 420));
    return args.includes('--json') ? JSON.parse(r.stdout) : r.stdout;
  }
  run(['add', 'button', 'accordion', '--edition', edition, '--path', 'src/ui', '--yes']);
  assert.match(await readFile(join(cwd, '.zerone/.gitignore'), 'utf8'), /^\/backups\//);
  return { cwd, path, manifest, run, read };
}

for (const edition of ['2.0', '2.0-lite']) {
  const other = edition === '2.0' ? '2.0-lite' : '2.0';
  test(edition + ' previews and preserves additional palettes across update and edition switches', async (t) => {
    const { run, read, manifest } = await app(t, edition);
    const before = await read();
    const record = await readFile(manifest, 'utf8');
    const secondary = ['theme', 'set', '--palette', 'secondary', '--color', '#006B5F'];
    const preview = run([...secondary, '--dry-run', '--json']);
    assert.equal(preview.summary.outcome, 'preview');
    assert.equal(preview.tokens.length, 16);
    assert.ok(preview.tokens.every(({ name }) => name.startsWith('--color-secondary-')));
    assert.equal(await read(), before);
    assert.equal(await readFile(manifest, 'utf8'), record);
    run([...secondary, '--yes']);
    run(['theme', 'set', '--color', '#245', '--palette', 'tertiary', '--yes']);
    run(['token', 'rename', 'color/secondary', 'to', 'color/sea', '--yes']);
    assert.equal(run([...secondary, '--yes', '--json']).summary.outcome, 'unchanged');
    run(['theme', 'set', '--palette', 'secondary', '--color', '#345', '--yes']);

    for (const cmd of [
      ['update', '--all'],
      ['switch', '--edition', other],
      ['update', '--all'],
      ['switch', '--edition', edition],
    ]) {
      const report = run([...cmd, '--yes', '--json']);
      assert.ok(report.summary.complete);
      const updated = await read();
      const { byName } = tokenSheet(updated);
      assert.equal(byName.get('--color-sea-700')[0].value, '#334455');
      assert.equal(byName.get('--color-tertiary-700')[0].value, '#224455');
      assert.equal(byName.get('--color-primary-700')[0].value, '#5D72DB');
      assert.equal(byName.get('--brand-secondary')[0].value, 'var(--color-primary-800)');
      assert.equal(byName.get('--brand-tertiary')[0].value, 'var(--color-primary-900)');
      assert.doesNotMatch(updated, /--color-secondary-/);
      assert.equal(updated.match(/--color-(?:sea|tertiary)-[\w-]+:/g).length, 32);
      const base = readBase(JSON.parse(await readFile(manifest)));
      assert.ok(!base.byName.has('--color-sea-700') && !base.byName.has('--color-tertiary-700'));
    }
  });

  test(
    edition + ' theme set, named palette, update, switch and return with customized Global and Alias values',
    async (t) => {
      const { cwd, path, manifest, read, run } = await app(t, edition);
      run(['token', 'rename', 'color/primary', 'to', 'color/academy', '--yes']);
      const before = await read();
      const set = ['theme', 'set', '--color', '#006B5F', '--font', 'Be Vietnam Pro'];
      const preview = run([...set, '--dry-run', '--json']);
      assert.equal(preview.tokens.length, 17);
      assert.ok(preview.tokens.every(t => t.name.startsWith("--color-academy-") || t.name === "--font-family"));
      assert.ok(preview.contrast.pairs.some(p => p.mode === 'dark' && p.role === 'brand text' && p.status === 'review'));
      assert.equal(preview.contrast.unverified, 0);
      assert.equal(preview.summary.outcome, 'preview');
      assert.equal(await read(), before);
      assert.match(run(set, 0, 'n\n'), /cancelled/);
      assert.equal(await read(), before);
      assert.equal(run([...set, '--yes', '--json']).summary.updated, 1);
      assert.equal(run([...set, '--yes', '--json']).summary.outcome, 'unchanged');
      const dir = join(cwd, '.zerone/backups');
      const theme = (await readdir(dir)).find((f) => f.startsWith('theme-'));
      assert.equal(await readFile(join(dir, theme, 'src/ui/zerone-tokens.css'), 'utf8'), before);
      const custom =
        (await read())
          .replace(/--space-gap-12:\s*[^;]+;/, '--space-gap-12: 0.8rem;')
          .replace(
            '--brand-primary: var(--color-academy-700);',
            '--brand-primary: var(--color-academy-800);',
          ) + '\n:root { --app-custom: var(--color-academy-700); }\n';
      await writeFile(path, custom);
      const check = async (target) => {
        const css = await read();
        assert.match(css, /--color-academy-700:\s*#006B5F/i);
        assert.match(css, /--font-family: "Be Vietnam Pro"/);
        assert.match(css, /--brand-primary: var\(--color-academy-800\)/);
        assert.match(css, /--space-gap-12: 0.8rem/);
        assert.match(css, /--app-custom: var\(--color-academy-700\)/);
        assert.doesNotMatch(css, /--color-primary-/);
        assert.equal(css.includes('--component-button-brand-solid'), target === '2.0');
        const state = JSON.parse(await readFile(manifest));
        assert.equal(state.edition, target);
        const base = readBase(state);
        assert.notEqual(base.byName.get('--color-academy-700')[0].value.toUpperCase(), '#006B5F');
        const tokens = tokenSheet(css);
        for (const [name, entries] of base.byName) {
          assert.equal(tokens.byName.get(name)?.length, entries.length, name);
          if (
            !['--space-gap-12', '--font-family', '--brand-primary'].includes(name) &&
            !name.startsWith('--color-academy-')
          )
            assert.deepEqual(
              tokens.byName.get(name).map((x) => x.value),
              entries.map((x) => x.value),
              name,
            );
        }
      };
      await check(edition);
      for (const target of [other, edition]) {
        const cmd = ['switch', '--edition', target];
        const previous = await read();
        const preview = run([...cmd, '--dry-run', '--json']);
        assert.ok(preview.tokenMerge.retained.includes('--color-academy-700'));
        assert.equal(await read(), previous);
        const switched = run([...cmd, '--yes', '--json']);
        assert.ok(switched.updated.includes('src/ui/zerone-tokens.css'));
        await check(target);
        run(['update', '--all', '--yes', '--json']);
        await check(target);
      }
    },
  );

  test(
    edition + ' update merges a new token, replaces a factory default and protects overlapping changes',
    async (t) => {
      const { path, manifest, read, run } = await app(t, edition);
      const state = JSON.parse(await readFile(manifest));
      const initial = await read();
      const older = initial
        .replace(/^\s*--color-primary-950:.*$/m, '')
        .replace('--color-primary-700: #5D72DB;', '--color-primary-700: #040404;')
        .replace('--color-primary-600: #6880F6;', '--color-primary-600: #030303;');
      state.tokenBaseline = recordBase(older);
      await writeFile(manifest, JSON.stringify(state));
      const local = older.replace('#040404', '#006B5F');
      await writeFile(path, local);
      const cmd = ['update', '--all'];
      const preview = run([...cmd, '--dry-run', '--json']);
      assert.ok(preview.conflicts.includes('--color-primary-700'));
      assert.ok(preview.tokenMerge.added.includes('--color-primary-950'));
      assert.equal(await read(), local);
      const updated = run([...cmd, '--yes', '--json']);
      assert.equal(updated.summary.outcome, 'conflict');
      assert.equal(updated.summary.complete, false);
      const after = await read();
      assert.match(after, /--color-primary-700: #006B5F;/);
      assert.match(after, /--color-primary-600: #6880F6;/);
      assert.match(after, /--color-primary-950:/);
      run([...cmd, '--yes']);
      assert.equal(await read(), after);
      const removed =
        edition === '2.0' ? '--component-checkbox-background-default' : '--radius-component-button';
      const bad = after.replace(new RegExp(removed + ':[^;]+;'), removed + ': 8px;');
      assert.notEqual(bad, after);
      await writeFile(path, bad);
      const record = await readFile(manifest, 'utf8');
      const blocked = run(['switch', '--edition', other, '--yes', '--json'], 1);
      assert.equal(blocked.summary.outcome, 'conflict');
      assert.equal(blocked.summary.complete, false);
      assert.ok(blocked.conflicts.includes(removed));
      assert.equal(await read(), bad);
      assert.equal(await readFile(manifest, 'utf8'), record);
    },
  );
}
