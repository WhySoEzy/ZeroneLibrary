import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import metadata from '../package.json' with { type: 'json' };
import { diagnose, skills, versionSummary } from '../scripts/zerone-inspect.mjs';

const hash = (input) => createHash('sha256').update(input).digest('hex');

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'zerone-inspection-'));
  t.after(async () => {
    assert.equal(dirname(root), tmpdir());
    await rm(root, { force: true, recursive: true });
  });
  const save = async (path, text) => {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), text);
  };
  const previous = process.env.CODEX_HOME;
  process.env.CODEX_HOME = join(root, 'local-codex');
  t.after(() => {
    if (previous === undefined) delete process.env.CODEX_HOME;
    else process.env.CODEX_HOME = previous;
  });
  await save('current.md', 'Official copy\n');
  return { root, save, check: (state) => skills(root, [[join(root, 'current.md'), 'SKILL.md']], state) };
}

function report(packageManager) {
  return {
    paths: { components: 'src/custom/path', assets: 'public/assets/custom/path' },
    tracked: true,
    missingFiles: [],
    modifiedFiles: [],
    skills: [],
    packageManager,
  };
}

test('dependency, order and import hints use the project manager and relative component path', async (t) => {
  const { root } = await fixture(t);
  const sources = new Map([
    ['src/main.tsx', ''],
    ['src/custom/path/LucideIconBase.tsx', ''],
  ]);
  for (const manager of ['npm', 'pnpm', 'yarn', 'bun']) {
    const result = await diagnose(root, report(manager), sources, {});
    const command = manager === 'npm' ? 'npm install' : manager + ' add';
    assert.ok(
      result.some((f) =>
        f.message.includes(command + ' lucide-react@' + metadata.devDependencies['lucide-react']),
      ),
    );
    assert.ok(result.some((f) => f.message.includes(command + ' react-dom')));
    const hint = result.find((f) => f.code === 'theme').message;
    assert.ok(hint.includes('src/main.tsx'));
    assert.ok(
      hint.includes(
        'import "./custom/path/zerone-tokens.css"; import "./custom/path/zerone-typography.css";',
      ),
    );
  }
  const styles = new Map([
    [
      'src/pages/site.css',
      '@import "../custom/path/zerone-typography.css";\n@import "../custom/path/zerone-tokens.css";',
    ],
  ]);
  const order = (await diagnose(root, report('yarn'), styles, {})).find((f) => f.code === 'order');
  assert.ok(order.message.includes('@import "../custom/path/zerone-tokens.css";'));
});

test('version reporting separates running CLI and last source baseline, without guessing for old projects', () => {
  const current = versionSummary({ sourceVersion: metadata.version }, [], 'npm');
  assert.equal(current.relation, 'current');
  assert.equal(current.action, null);
  assert.equal(versionSummary(undefined, [], 'bun').source, null);
  assert.equal(versionSummary({ release: { tag: 'unknown' } }, [], 'bun').relation, 'unknown');
  const older = versionSummary({ release: { tag: 'v0.0.1' } }, [], 'pnpm');
  assert.equal(older.source, '0.0.1');
  assert.equal(older.relation, 'older');
  assert.equal(older.action, 'pnpm exec zerone update --all --dry-run');
  const newer = versionSummary({ sourceVersion: '9000.0.0' }, [], 'yarn');
  assert.equal(newer.relation, 'newer');
  assert.equal(newer.action, 'yarn zerone upgrade');
});

test('skill output distinguishes a tracked old version, local edit, unverified content and a missing file', async (t) => {
  const { check, save, root } = await fixture(t);
  const file = 'skills/zerone-library/SKILL.md';
  const state = { sourceVersion: '0.0.1', files: { [file]: hash('old') } };
  assert.equal((await check(state))[0].status, 'missing');
  await save(file, 'old');
  assert.equal((await check(state))[0].status, 'older');
  assert.equal((await check(undefined))[0].status, 'unknown');
  await save(file, 'Customized');
  const versions = await check(state);
  assert.equal(versions[0].version, '0.0.1');
  assert.equal(versions[0].status, 'edited');
  assert.deepEqual(versions[0].details, [{ file: 'SKILL.md', reason: 'edited' }]);
  const findings = await diagnose(
    root,
    { ...report('bun'), skills: versions, versions: versionSummary(state, versions, 'bun') },
    new Map(),
    {},
  );
  assert.match(findings.find((f) => f.code === 'skill-mismatch').message, /preserve local edits/);
  assert.ok(findings.find((f) => f.code === 'source-version').message.includes('bun run zerone update'));
  await save(file, 'Official copy\r\n');
  const [current] = await check(state);
  assert.equal(current.status, 'current');
  assert.equal(current.compatible, true);
  assert.deepEqual(current.different, []);
});

test('standalone skill history uses normalized hashes for both agents and Claude installs', async (t) => {
  const { save, check } = await fixture(t);
  for (const id of ['agents', 'claude']) {
    await save('.' + id + '/skills/zerone-library/SKILL.md', 'old\r\n');
    await save(
      '.zerone/skill-' + id + '.json',
      JSON.stringify({ version: '0.0.1', files: { 'SKILL.md': hash('old\n') } }),
    );
  }
  const versions = await check({});
  assert.deepEqual(
    versions.map((s) => s.status),
    ['older', 'older'],
  );
  assert.match(
    versionSummary({}, versions, 'pnpm').messages.join('\n'),
    /pnpm exec zerone skill update claude/,
  );
  await save('.agents/skills/zerone-library/SKILL.md', 'custom');
  await save('.zerone/skill-claude.json', 'broken');
  assert.deepEqual(
    (await check({})).map((s) => s.status),
    ['edited', 'unknown'],
  );
});

for (const edition of ['2.0', '2.0-lite'])
  test('status and doctor report actual versions and preserve custom skills for ' + edition, async (t) => {
    const { root, save } = await fixture(t);
    await save(
      'package.json',
      JSON.stringify({ devDependencies: { 'lucide-react': metadata.devDependencies['lucide-react'] } }),
    );
    const cli = fileURLToPath(new URL('../scripts/zerone.mjs', import.meta.url));
    const run = (args, status = 0) => {
      const result = spawnSync(process.execPath, [cli, ...args.split(' ')], {
        cwd: root,
        encoding: 'utf8',
        input: '',
        timeout: 15000,
      });
      assert.equal(result.status, status, String(result.stderr || result.stdout).slice(0, 250));
      return args.includes('--json') ? JSON.parse(result.stdout) : result.stdout;
    };
    run('init --edition ' + edition + ' --path src/brand --yes');
    run('skill install');
    const report = run('status --json');
    assert.equal(report.versions.source, metadata.version);
    assert.equal(report.versions.relation, 'current');
    assert.deepEqual(
      report.skills.map((s) => [s.id, s.status]),
      [
        ['project', 'current'],
        ['agents', 'current'],
      ],
    );
    await save('skills/zerone-library/SKILL.md', 'Customized instructions');
    const diagnosis = run('doctor --json', 1);
    assert.equal(diagnosis.skills.find((s) => s.id === 'project').status, 'edited');
    assert.equal(diagnosis.skills.find((s) => s.id === 'agents').status, 'current');
    assert.ok(
      diagnosis.findings.some((f) => f.code === 'theme' && f.message.includes('./brand/zerone-tokens.css')),
    );
    assert.match(run('status'), /preserve local edits/);
  });
