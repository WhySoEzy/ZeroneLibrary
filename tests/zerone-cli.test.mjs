import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../scripts/zerone.mjs', import.meta.url));

for (const edition of ['2.0', '2.0-lite']) {
  test(`the CLI copies only ${edition} and safely handles reruns`, async (context) => {
    const project = await mkdtemp(join(tmpdir(), 'zerone-cli-test-'));
    context.after(() => rm(project, { recursive: true, force: true }));
    await writeFile(join(project, 'package.json'), '{"name":"test-app"}\n');

    const run = () => spawnSync(process.execPath, [cli, 'init', '--edition', edition], {
      cwd: project, encoding: 'utf8',
    });
    const source = new URL(`../editions/${edition}/`, import.meta.url);
    const output = join(project, 'src', 'zerone');
    const installed = run();
    assert.equal(installed.status, 0, installed.stderr);
    for (const name of ['Button.tsx', 'Button.css', 'zerone-tokens.css']) {
      assert.deepEqual(await readFile(join(output, name)), await readFile(new URL(name, source)));
    }
    const legacyPath = join(output, 'zerone-library.md');
    await assert.rejects(readFile(legacyPath), { code: 'ENOENT' });
    const skill = new URL('../skills/zerone/', import.meta.url);
    for (const name of ['SKILL.md', ...(await readdir(new URL('references/', skill))).map((file) => `references/${file}`)]) {
      assert.deepEqual(await readFile(join(project, 'skills', 'zerone', name)), await readFile(new URL(name, skill)));
    }
    const assetRoot = new URL('public/assets/', source);
    const asset = (await readdir(assetRoot, { recursive: true, withFileTypes: true })).find((entry) => entry.isFile());
    const relativeAsset = fileURLToPath(assetRoot).length;
    const assetPath = join(asset.parentPath, asset.name);
    assert.deepEqual(await readFile(join(project, 'public', 'assets', assetPath.slice(relativeAsset))), await readFile(assetPath));

    await writeFile(legacyPath, '# My edited reference');
    const rerun = run();
    assert.equal(rerun.status, 0, rerun.stderr);
    assert.match(rerun.stdout, /0 files copied/);
    assert.match(rerun.stdout, /Kept the existing src\/zerone\/zerone-library\.md/);
    assert.equal(await readFile(legacyPath, 'utf8'), '# My edited reference');

    await writeFile(join(output, 'Button.tsx'), '// local changes');
    await rm(join(output, 'Button.css'));
    const conflict = run();
    assert.equal(conflict.status, 1);
    assert.match(conflict.stderr, /Button\.tsx/);
    assert.equal(await readFile(join(output, 'Button.tsx'), 'utf8'), '// local changes');
    await assert.rejects(readFile(join(output, 'Button.css')), { code: 'ENOENT' });
  });
}
