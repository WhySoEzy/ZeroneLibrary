import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { commands } from '../scripts/zerone-commands.mjs';
import { recordBase } from '../scripts/zerone-merge.mjs';
import pkg from '../package.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
const tokens = 'src/ui/zerone-tokens.css';

async function fixture(t, edition) {
  const cwd = await mkdtemp(join(tmpdir(), 'zerone-managed-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const file = (name) => join(cwd, name);
  const read = (name = tokens) => readFile(file(name), 'utf8');
  const write = (name, text) => writeFile(file(name), text);
  await write('package.json', JSON.stringify({ devDependencies: pkg.devDependencies }));
  function run(command, status = 0, input = '') {
    const p = spawnSync(process.execPath, [join(root, 'scripts/zerone.mjs'), ...command.split(' ')], {
      cwd,
      input,
      encoding: 'utf8',
      timeout: 30000,
      env: {
        ...process.env,
        NODE_PATH: join(root, 'node_modules'),
        CODEX_HOME: file('no-skills'),
        npm_config_offline: 'true',
      },
    });
    assert.equal(p.status, status, command + ' ' + (p.stderr || p.stdout).slice(-500));
    return command.includes('--json') ? JSON.parse(p.stdout) : p.stdout;
  }
  run('add button --edition ' + edition + ' --path src/ui --yes');
  await write('src/main.tsx', "import './ui/zerone-tokens.css';\nimport './ui/zerone-typography.css';\n");
  function checkTheme(manual) {
    const report = run('doctor --json');
    assert.deepEqual(report.modifiedFiles, manual ? [tokens] : []);
    assert.deepEqual(
      report.findings.filter((f) => f.code === 'local-edit').map((f) => f.message),
      manual ? [tokens] : [],
    );
    assert.equal(report.managedTheme, manual ? undefined : tokens);
  }
  return { run, read, write, checkTheme };
}

for (const edition of ['2.0', '2.0-lite']) {
  const other = edition === '2.0' ? '2.0-lite' : '2.0';
  test(edition + ' distinguishes CLI theme edits from later manual changes', async (t) => {
    const { run, read, write, checkTheme } = await fixture(t, edition);
    run('theme set --color #006B5F --font InterTight --yes');
    checkTheme(false);
    run('token rename color/primary to color/academy --yes');
    checkTheme(false);
    const audit = run('doctor --ui --json');
    assert.equal(audit.contrast.pairs.length, 24);
    assert.ok(audit.contrast.review > 0);
    assert.ok(audit.contrast.pairs.filter(p => p.role === 'inverse solid button').every(p => p.status === 'pass'));
    assert.equal(audit.contrast.unverified, 0);
    const plan = run('switch --edition ' + other + ' --strict --dry-run --json');
    assert.ok(plan.ok && plan.preview);
    assert.ok(run('switch --edition ' + other + ' --strict --yes --json').summary.complete);
    checkTheme(false);
    assert.ok(run('update --all --strict --yes --json').summary.complete);
    checkTheme(false);
    const managed = await read();
    assert.match(managed, /--color-academy-700: #006B5F;/);
    assert.match(managed, /--font-family: InterTight;/);

    const manual = managed + '\n:root { --app-accent: var(--color-academy-700); }\n';
    await write(tokens, manual);
    checkTheme(true);
    run('update --all --yes');
    checkTheme(true);
    assert.equal(await read(), manual);
    const blocked = run('update --all --yes --overwrite --json', 1);
    assert.match(blocked.error, /--yes cannot override local edits/);
    assert.equal(await read(), manual);
  });

  test(edition + ' theme set never adopts an earlier manual edit', async (t) => {
    const { run, read, write, checkTheme } = await fixture(t, edition);
    const manual = (await read()).replace(/--space-gap-12:[^;]+;/, '--space-gap-12: 0.8rem;');
    assert.notEqual(manual, await read());
    await write(tokens, manual);
    run('theme set --color #345 --yes');
    checkTheme(true);
    run('token rename color/primary to color/ocean --yes');
    run('switch --edition ' + other + ' --yes');
    run('update --all --yes');
    checkTheme(true);
    assert.match(await read(), /--space-gap-12: 0.8rem;/);
    assert.match(await read(), /--color-ocean-700: #334455;/);
  });
}

test('strict is opt-in for updates and switches, including skips and cancellation', async (t) => {
  assert.deepEqual(
    commands
      .filter((c) => c.options.includes('strict'))
      .map((c) => c.name)
      .sort(),
    ['skill update', 'switch', 'update', 'upgrade'],
  );
  const { run, write, read } = await fixture(t, '2.0');
  assert.equal(run('doctor --strict --json', 1).ok, false);
  assert.equal(run('update --all --strict --dry-run --json').ok, true);
  const path = 'src/ui/Button.css';
  const original = await read(path);
  await write(path, '/* local */');
  for (const mode of ['--dry-run', '--yes']) {
    const command = 'update --all ' + mode + ' --json';
    const normal = run(command);
    const strict = run(command + ' --strict', 1);
    assert.equal(normal.ok, true);
    assert.equal(strict.ok, false);
    assert.deepEqual(strict.summary, normal.summary);
    assert.equal(strict.summary.complete, false);
    assert.deepEqual(strict.skipped, [path]);
    assert.equal(await read(path), '/* local */');
  }
  assert.match(run('update --all --strict --overwrite', 1, 'n\n'), /cancelled/);
  assert.equal(await read(path), '/* local */');
  run('update --all --strict --overwrite', 0, 'y\n');
  assert.equal(await read(path), original);
});

test('strict signals token conflicts and retains local values', async (t) => {
  const { run, write, read } = await fixture(t, '2.0-lite');
  const manifest = '.zerone/install.json';
  const state = JSON.parse(await read(manifest));
  const old = (await read()).replace('--color-primary-700: #5D72DB;', '--color-primary-700: #040404;');
  state.tokenBaseline = recordBase(old);
  await write(manifest, JSON.stringify(state));
  const manual = old.replace('#040404', '#006B5F');
  await write(tokens, manual);
  for (const mode of ['--dry-run', '--yes']) {
    const result = run('update --all --strict --json ' + mode, 1);
    assert.equal(result.ok, false);
    assert.equal(result.summary.complete, false);
    assert.deepEqual(result.conflicts, ['--color-primary-700']);
    assert.equal(await read(), manual);
  }
});
