import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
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

  test(`updates ${edition} only after confirmation, with backups and edition checks`, async (context) => {
    const project = await mkdtemp(join(tmpdir(), 'zerone-update-test-'));
    context.after(() => rm(project, { recursive: true, force: true }));
    await writeFile(join(project, 'package.json'), '{"name":"test-app"}\n');
    const typography = 'src/zerone/zerone-typography.css';
    const button = 'src/zerone/Button.tsx';
    const legacyDocument = join(project, 'src', 'zerone', 'zerone-library.md');
    const editedDocument = '# My edited reference\n';
    const statePath = join(project, '.zerone', 'install.json');
    const backups = join(project, '.zerone', 'backups');
    const run = (args, input, selectedEdition = edition) => spawnSync(process.execPath, [cli, ...args, '--edition', selectedEdition], {
      cwd: project, input, encoding: 'utf8', timeout: 10000,
    });
    const oldCss = '/* previous typography release */\n';
    const oldButton = '// previous Button release\n';
    const localButtonCss = '/* my custom Button CSS */\n';
    const expectedCss = await readFile(new URL(`../editions/${edition}/zerone-typography.css`, import.meta.url));
    const expectedButton = await readFile(new URL(`../editions/${edition}/Button.tsx`, import.meta.url));

    const install = run(['init']);
    assert.equal(install.status, 0, install.stderr);
    const state = JSON.parse(await readFile(statePath));
    for (const [file, data] of [[typography, oldCss], [button, oldButton]]) {
      await writeFile(join(project, file), data);
      state.files[file] = createHash('sha256').update(data).digest('hex');
    }
    await writeFile(statePath, JSON.stringify(state));
    await writeFile(join(project, 'src/zerone/Button.css'), localButtonCss);
    await writeFile(legacyDocument, editedDocument);
    const oppositeEdition = edition === '2.0' ? '2.0-lite' : '2.0';
    const wrongEdition = run(['update', '--all'], 'y\n', oppositeEdition);
    assert.equal(wrongEdition.status, 1);
    assert.match(wrongEdition.stderr, /Choose the same edition/);

    const cancelled = run(['update', 'zerone-typography.css'], 'n\n');
    assert.equal(cancelled.status, 0, cancelled.stderr);
    assert.match(cancelled.stdout, /Update src\/zerone\/zerone-typography\.css[\s\S]*Apply these updates\?[\s\S]*Update cancelled/);
    assert.equal(await readFile(join(project, typography), 'utf8'), oldCss);
    await assert.rejects(readdir(backups), { code: 'ENOENT' });

    const single = run(['update', typography], 'y\n');
    assert.equal(single.status, 0, single.stderr);
    assert.deepEqual(await readFile(join(project, typography)), expectedCss);
    assert.equal(await readFile(join(project, button), 'utf8'), oldButton);
    const [firstBackup] = await readdir(backups);
    assert.equal(await readFile(join(backups, firstBackup, typography), 'utf8'), oldCss);
    await assert.rejects(readFile(join(backups, firstBackup, button)), { code: 'ENOENT' });

    const all = run(['update', '--all'], 'y\n');
    assert.equal(all.status, 0, all.stderr);
    assert.match(all.stdout, /Skip src\/zerone\/Button\.css \(local edits/);
    assert.match(all.stdout, /Keep src\/zerone\/zerone-library\.md/);
    assert.deepEqual(await readFile(join(project, button)), expectedButton);
    const secondBackup = (await readdir(backups)).find((name) => name !== firstBackup);
    assert.equal(await readFile(join(backups, secondBackup, button), 'utf8'), oldButton);
    assert.equal(await readFile(join(project, 'src/zerone/Button.css'), 'utf8'), localButtonCss);

    const override = run(['update', 'Button.css', '--overwrite'], 'y\n');
    assert.equal(override.status, 0, override.stderr);
    assert.match(override.stdout, /Replace local edits src\/zerone\/Button\.css/);

    const forcedAll = run(['update', '--all', '--overwrite'], 'y\n');
    assert.equal(forcedAll.status, 0, forcedAll.stderr);
    assert.match(forcedAll.stdout, /Keep src\/zerone\/zerone-library\.md/);
    assert.match(forcedAll.stdout, /No files to update/);
    assert.equal(await readFile(legacyDocument, 'utf8'), editedDocument);

    await rm(statePath);
    await writeFile(join(project, typography), oldCss);
    const legacy = run(['update', 'zerone-typography.css'], 'y\n');
    assert.equal(legacy.status, 0, legacy.stderr);
    assert.match(legacy.stdout, /Replace \(previous version untracked\)/);
    assert.deepEqual(await readFile(join(project, typography)), expectedCss);
  });
}
