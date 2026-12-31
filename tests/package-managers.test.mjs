import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { candidates, detectManager, lockfiles, resolvedCommit } from '../scripts/zerone-managers.mjs';
import { isPinnedZeroneRelease, lockedZeroneCommit } from '../scripts/zerone-upgrade.mjs';

const cli = fileURLToPath(new URL('../scripts/zerone.mjs', import.meta.url));
const sha = 'a'.repeat(40);
const repo = 'https://github.com/WhySoEzy/ZeroneLibrary.git';

test('prefer project metadata over the launcher and handle mixed signals', () => {
  assert.deepEqual(candidates({}, []), ['npm']);
  assert.deepEqual(candidates({}, [], 'bun/1.4'), ['bun']);
  for (const [pm, files] of Object.entries(lockfiles)) {
    for (const file of files) assert.deepEqual(candidates({}, [file], 'npm/11'), [pm]);
    assert.deepEqual(candidates({packageManager: pm + '@1.0.0'}, []), [pm]);
  }
  assert.deepEqual(candidates({packageManager:'yarn@4'}, ['pnpm-lock.yaml']), ['yarn', 'pnpm']);
  assert.throws(() => candidates({packageManager: 'unknown@1'}, []), /Unsupported/);
});

for (const [pm, contents] of Object.entries({
  pnpm: '      zerone-library-source:\n        specifier: git+' + repo + '\n        version: git+' + repo + '#' + sha,
  yarn: '"zerone-library-source@' + repo + '#tag=v1.0.0":\n  resolution: "zerone-library-source@' + repo + '#commit=' + sha + '"',
  bun: '    "zerone-library-source": ["zerone-library-source@git+' + repo.replace('.com/', '.com:443/') + '#' + sha + '", {}, "' + sha + '"],',
})) {
  test(pm + ' checks resolved Zerone commits, ignoring unrelated locks', () => {
    assert.equal(lockedZeroneCommit(resolvedCommit(pm, contents)), sha);
    assert.equal(resolvedCommit(pm, contents.replaceAll('WhySoEzy', 'unrelated')), null);
    assert.equal(resolvedCommit(pm, contents.replaceAll('zerone-library-source','other')), null);
    assert.equal(resolvedCommit(pm, contents + '\n' + contents.replaceAll(sha, 'b'.repeat(40))), null);
  });
}
test('recognize pinned Yarn and Bun Git specs', () => {
  assert.ok(isPinnedZeroneRelease(repo + '#tag=v1.0.0', {tag: 'v1.0.0', commit: sha}));
  assert.ok(isPinnedZeroneRelease('git+' + repo.replace('.com/', '.com:443/') + '#' + sha, {commit: sha}));
});

test('mixed lockfiles and a missing manager fail without writing dependencies or components', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'zerone-pm-'));
  const manifest = '{"dependencies":{"react":"19.0.0"}}';
  const run = () => spawnSync(process.execPath, [cli, 'add', 'button', '--edition', '2.0', '--yes'], {
    cwd, encoding: 'utf8', env: { ...process.env, CI: '1', PATH: cwd },
  });
  try {
    await writeFile(join(cwd, 'package.json'), manifest);
    await writeFile(join(cwd, 'pnpm-lock.yaml'), 'original');
    assert.equal(await detectManager(cwd, false), 'pnpm');
    const failed = run();
    assert.notEqual(failed.status, 0);
    assert.match(failed.stderr, /Package files restored/);
    assert.equal(await readFile(join(cwd, 'package.json'), 'utf8'), manifest);
    assert.equal(await readFile(join(cwd, 'pnpm-lock.yaml'), 'utf8'), 'original');
    await writeFile(join(cwd, 'yarn.lock'), '');
    assert.match(run().stderr, /Conflicting package managers/);
    const files = await readdir(cwd);
    assert.ok(!files.includes('src') && !files.includes('package-lock.json'));
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});
