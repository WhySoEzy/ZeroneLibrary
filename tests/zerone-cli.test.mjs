import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { format } from 'prettier';

const cli = fileURLToPath(new URL('../scripts/zerone.mjs', import.meta.url));

for (const edition of ['2.0', '2.0-lite']) {
  test(`installs merged Tree Select in ${edition} and migrates the old manifest entry`, async context => {
    const project = await mkdtemp(join(tmpdir(), 'zerone-tree-select-'));
    context.after(() => rm(project, { recursive: true, force: true }));
    await writeFile(join(project, 'package.json'), '{}');
    const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd: project, encoding: 'utf8' });
    const list = run('list', '--edition', edition);
    assert.equal(list.status, 0, list.stderr);
    assert.match(list.stdout, /^tree-select$/m);
    assert.doesNotMatch(list.stdout, /^tree-select-support-item$/m);

    const oldCommand = run('add', 'tree-select-support-item', '--edition', edition);
    assert.equal(oldCommand.status, 1);
    assert.match(oldCommand.stderr, /Unknown component tree-select-support-item/);

    const add = run('add', 'tree-select', '--edition', edition);
    assert.equal(add.status, 0, add.stderr);
    assert.match(run('status').stdout, /^Release: unknown$/m);
    const source = join(project, 'src', 'zerone');
    assert.match(await readFile(join(source, 'TreeSelect.tsx'), 'utf8'), /export function TreeSelectSupportItem/);
    assert.match(await readFile(join(source, 'TreeSelect.css'), 'utf8'), /\.tree-support-item/);
    for (const file of ['TreeSelectSupportItem.tsx', 'TreeSelectSupportItem.css']) {
      await assert.rejects(readFile(join(source, file)), { code: 'ENOENT' });
    }

    const manifest = join(project, '.zerone', 'install.json');
    const state = JSON.parse(await readFile(manifest, 'utf8'));
    state.components = ['tree-select-support-item'];
    await writeFile(manifest, JSON.stringify(state));
    const update = run('update', '--all', '--edition', edition);
    assert.equal(update.status, 0, update.stderr);
  });
}

test('prune distinguishes component imports from icon names and internal CSS classes', async context => {
  const project = await mkdtemp(join(tmpdir(), 'zerone-prune-references-'));
  context.after(() => rm(project, { recursive: true, force: true }));
  await writeFile(join(project, 'package.json'), '{}');
  const run = (args, input) => {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd: project, input, encoding: 'utf8', timeout: 15000 });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  run(['init', '--edition', '2.0']);
  await writeFile(join(project, 'src/App.tsx'), [
    "export { Modal } from './zerone/Modal';",
    'export const Markup = () => <span className="tooltip-body" />;',
  ].join('\n'));
  const tokens = join(project, 'src/zerone/zerone-tokens.css');
  const manifest = join(project, '.zerone/install.json');
  const before = await readFile(tokens, 'utf8');
  const originalManifest = await readFile(manifest, 'utf8');
  const output = run(['prune', '--apply'], 'y\n');
  for (const name of ['button', 'calendar', 'drawer', 'sidebar', 'table']) {
    assert.ok(output.split('\n').includes(`  Remove component ${name}`), `${name} should be pruned`);
  }
  for (const file of ['Button.profile.css', 'Calendar.tsx', 'Drawer.tsx', 'Sidebar.tsx', 'Table.tsx']) {
    await assert.rejects(readFile(join(project, 'src/zerone', file)), { code: 'ENOENT' });
  }
  for (const file of ['Modal.tsx', 'CloseButton.tsx', 'Tooltip.css']) assert.ok(await readFile(join(project, 'src/zerone', file)));
  const after = await readFile(tokens, 'utf8');
  assert.match(run(['prune', 'undo', '--dry-run']), /Restore src\/zerone\/Drawer\.tsx/);
  assert.match(run(['prune', 'undo'], 'n\n'), /Prune undo cancelled/);
  assert.equal(await readFile(tokens, 'utf8'), after);
  await writeFile(tokens, `${after}\n/* local edit after pruning */\n`);
  const conflict = spawnSync(process.execPath, [cli, 'prune', 'undo'], { cwd: project, input: 'y\n', encoding: 'utf8', timeout: 15000 });
  assert.equal(conflict.status, 1);
  assert.match(conflict.stderr, /zerone-tokens\.css changed after pruning/);
  await writeFile(tokens, after);
  assert.match(run(['prune', 'undo'], 'y\n'), /Prune undone/);
  assert.equal(await readFile(tokens, 'utf8'), before);
  assert.equal(await readFile(manifest, 'utf8'), originalManifest);
  assert.ok(await readFile(join(project, 'src/zerone/Button.profile.css')));
  assert.match(run(['prune', 'undo'], 'y\n'), /No applied prune to undo/);
  run(['prune', '--apply'], 'y\n');
  run(['update', '--all', '--edition', '2.0'], 'y\n');
  await assert.rejects(readFile(join(project, 'src/zerone', 'Button.profile.css')), { code: 'ENOENT' });
});

for (const edition of ['2.0', '2.0-lite']) {
  test(`prunes and restores Zerone ${edition} components and tokens`, async context => {
    const project = await mkdtemp(join(tmpdir(), 'zerone-prune-test-'));
    context.after(() => rm(project, { recursive: true, force: true }));
    await writeFile(join(project, 'package.json'), '{}');
    const run = (args, input) => {
      const result = spawnSync(process.execPath, [cli, ...args], { cwd: project, input, encoding: 'utf8', timeout: 15000 });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout;
    };
    const css = join(project, 'src/zerone/zerone-tokens.css');
    const install = join(project, '.zerone/install.json');
    run(['add', 'button', 'modal', 'avatar', '--edition', edition]);
    const before = await readFile(css, 'utf8');
    await writeFile(join(project, 'src/App.tsx'), [
      "import { Modal } from './zerone/Modal';",
      "import { Button } from './zerone/Button';",
      'export const css = `var(--color-blue-${shade})`;',
      'export const accent = "var(--bg-brand-primary)";',
    ].join('\n'));
    const preview = run(['prune']);
    assert.match(preview, /Remove component avatar/);
    assert.doesNotMatch(preview, /Remove component (?:modal|close-button|button)\b/);
    assert.match(preview, /Remove token --color-primary-950/);
    assert.doesNotMatch(preview, /Remove token --color-primary-600\b|Remove token --color-blue-900\b/);
    assert.match(preview, /Review dynamic token references in src\/App\.tsx/);
    assert.equal(await readFile(css, 'utf8'), before);
    assert.match(run(['prune', '--apply'], 'n\n'), /Prune cancelled/);
    assert.equal(await readFile(css, 'utf8'), before);

    const applied = run(['prune', '--apply'], 'y\n');
    const backups = join(project, '.zerone/backups');
    const folder = /Backup saved to \.zerone\/backups\/([^/]+)/.exec(applied)[1];
    assert.equal(await readFile(join(backups, folder, 'src/zerone/zerone-tokens.css'), 'utf8'), before);
    await assert.rejects(readFile(join(project, 'src/zerone/Avatar.tsx')), { code: 'ENOENT' });
    assert.ok(await readFile(join(project, 'src/zerone/CloseButton.tsx')));
    assert.doesNotMatch(await readFile(css, 'utf8'), /--color-primary-950\s*:/);
    assert.ok(JSON.parse(await readFile(install, 'utf8')).prunedComponents.includes('avatar'));
    run(['update', '--all', '--edition', edition], 'y\n');
    await assert.rejects(readFile(join(project, 'src/zerone/Avatar.tsx')), { code: 'ENOENT' });
    assert.doesNotMatch(await readFile(css, 'utf8'), /--color-primary-950\s*:/);

    const addAlias = run(['token', 'group', 'add', 'bg/dim/orange'], 'y\n');
    assert.match(addAlias, /Add --color-orange-dark-40 \(required by --bg-dim-orange-primary\)/);
    const withAlias = await readFile(css, 'utf8');
    assert.match(withAlias, /--bg-dim-orange-primary: var\(--color-orange-50\)/);
    assert.equal((withAlias.match(/--bg-dim-orange-primary: var\(--color-orange-dark-40\)/g) ?? []).length, 2);

    run(['token', 'rename', 'color/primary', 'to', 'color/bluesea'], 'y\n');
    const groupArgs = ['token', 'group', 'add', 'color/primary', '--and', 'color/red'];
    assert.match(run([...groupArgs, '--dry-run']), /Add --color-bluesea-950[\s\S]*Add --color-red-/);
    assert.doesNotMatch(await readFile(css, 'utf8'), /--color-bluesea-950\s*:/);
    for (const args of [['token', 'add', 'color/primary/950'], ['token', 'group', 'add', 'color/primary/950'], ['token', 'group', 'add', 'color/primary', 'color/red'], [...groupArgs, '--and']]) {
      const invalid = spawnSync(process.execPath, [cli, ...args], { cwd: project, input: 'y\n', encoding: 'utf8', timeout: 15000 });
      assert.equal(invalid.status, 1);
    }

    const custom = (await readFile(css, 'utf8')).replace(/(--color-bluesea-600:\s*)[^;]+/, '$1#123456');
    await writeFile(css, custom);
    const restoredGroups = run(groupArgs, 'y\n');
    assert.equal((restoredGroups.match(/\[y\/N\]/g) ?? []).length, 1);
    const restored = await readFile(css, 'utf8');
    assert.match(restored, /--color-bluesea-950\s*:/);
    assert.match(restored, /--color-red-900\s*:/);
    assert.ok(!JSON.parse(await readFile(install, 'utf8')).prunedTokens.includes('--color-bluesea-950'));
    assert.match(restored, /--color-bluesea-600:\s*#123456;/);
    assert.match(restored, /--color-bluesea-alpha-10\s*:/);
    assert.doesNotMatch(restored, /--color-primary-950\s*:/);
    run(['add', 'avatar']);
    assert.ok(await readFile(join(project, 'src/zerone/Avatar.tsx')));
    assert.ok(!JSON.parse(await readFile(install, 'utf8')).prunedComponents?.includes('avatar'));
    assert.match(await readFile(css, 'utf8'), /--color-bluesea-600:\s*#123456;/);
  });
}

for (const edition of ['2.0', '2.0-lite']) {
  test(`upgrades the CLI and selected ${edition} files after one confirmation`, async context => {
    const root = await mkdtemp(join(tmpdir(), 'zerone-upgrade-test-'));
    context.after(() => rm(root, { recursive: true, force: true }));
    const project = join(root, 'app');
    await mkdir(project);
    const oldSpec = 'github:WhySoEzy/ZeroneLibrary#v2.1.0';
    const manifest = JSON.stringify({ devDependencies: { 'zerone-library-source': oldSpec } });
    await writeFile(join(project, 'package.json'), manifest);
    const npm = join(root, 'npm-cli.js');
    const commit = 'a'.repeat(40);
    await writeFile(npm, `
const { cpSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } = require('node:fs');
const { join } = require('node:path');
const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const staging = manifest.name === 'zerone-upgrade-staging';
const spec = process.argv.at(-1);
if (!spec.endsWith(staging ? '#v9.0.0' : '#${commit}')) throw Error('Unexpected target ' + spec);
const lock = { packages: { 'node_modules/zerone-library-source': { resolved: 'git+ssh://git@github.com/WhySoEzy/ZeroneLibrary.git#${commit}' } } };
if (staging) {
  const candidate = join('node_modules', 'zerone-library-source');
  mkdirSync(join(candidate, 'scripts'), { recursive: true });
  writeFileSync(join(candidate, 'scripts', 'zerone-upgrade.mjs'), '');
  cpSync(join(process.env.ZERONE_TEST_SOURCE, 'editions', '${edition}'), join(candidate, 'editions', '${edition}'), { recursive: true });
  cpSync(join(process.env.ZERONE_TEST_SOURCE, 'skills'), join(candidate, 'skills'), { recursive: true });
  for (const path of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) cpSync(join(process.env.ZERONE_TEST_SOURCE, path), join(candidate, path));
  appendFileSync(join(candidate, 'editions', '${edition}', 'Button.css'), '\\n.button:hover { color: var(--color-primary-950); }\\n');
  appendFileSync(join(candidate, 'editions', '${edition}', 'Button.tsx'), '\\n// release\\n');
  if (process.env.ZERONE_TEST_ADDITIONS === '1') {
    const editionRoot = join(candidate, 'editions', '${edition}');
    const stylesheet = join(editionRoot, 'zerone-tokens.css');
    const tokens = readFileSync(stylesheet, 'utf8').replace(':root {', ':root {\\n  --color-primary-975: #111222;')
      .replace(/(--font-weight-semibold:\\s*)[^;]+/, '$1650')
      .replace(/(--color-primary-600:\\s*)[^;]+/, '$1#223399');
    writeFileSync(stylesheet, tokens);
    writeFileSync(join(editionRoot, 'TestCard.tsx'), "import './TestCard.css';\\nexport function TestCard() { return null; }\\n");
    writeFileSync(join(editionRoot, 'TestCard.css'), '.test-card { display: block }\\n');
    appendFileSync(join(editionRoot, 'Button.css'), '\\n.button[data-new] { color: var(--color-primary-975); }\\n');
  }
} else {
  manifest.devDependencies['zerone-library-source'] = 'github:WhySoEzy/ZeroneLibrary#${commit}';
  writeFileSync('package.json', JSON.stringify(manifest));
}
writeFileSync('package-lock.json', JSON.stringify(lock));
`);
    const mockRelease = 'data:text/javascript,' + encodeURIComponent(`
      globalThis.fetch = async url => {
        const { hostname, pathname } = new URL(url);
        if (hostname === 'github.com' && pathname.endsWith('/releases/latest')) {
          return Response.redirect('https://github.com/WhySoEzy/ZeroneLibrary/releases/tag/v9.0.0', 302);
        }
        if (pathname.endsWith('/tags')) return Response.json([{ name: 'v9.0.0', commit: { sha: '${commit}' } }]);
        if (pathname.endsWith('/releases/tags/v9.0.0')) {
          return Response.json({ tag_name: 'v9.0.0', draft: false, prerelease: false });
        }
        throw new Error('Unexpected request: ' + url);
      };
    `);
    const run = (args, input, additions = false) => spawnSync(process.execPath, ['--import', mockRelease, cli, ...args], {
      cwd: project, input, encoding: 'utf8', timeout: 15000,
      env: { ...process.env, npm_execpath: npm, ZERONE_TEST_SOURCE: fileURLToPath(new URL('../', import.meta.url)), ZERONE_TEST_ADDITIONS: additions ? '1' : '' },
    });
    assert.equal(run(['add', 'button', '--edition', edition]).status, 0);
    assert.match(run(['status']).stdout, /^Release: v2\.1\.0$/m);
    const rename = run(['token', 'rename', 'color/primary', 'to', 'color/bluesea'], 'y\n');
    assert.equal(rename.status, 0, rename.stderr);
    await writeFile(join(project, 'src/App.tsx'), "export { Button } from './zerone/Button';\n");
    const prune = run(['prune', '--apply'], 'y\n');
    assert.equal(prune.status, 0, prune.stderr);
    const tokens = join(project, 'src/zerone/zerone-tokens.css');
    assert.doesNotMatch(await readFile(tokens, 'utf8'), /--color-bluesea-950\s*:/);
    const button = join(project, 'src/zerone/Button.css');
    const tsx = join(project, 'src/zerone/Button.tsx');
    const before = await readFile(button, 'utf8');
    const local = (await readFile(tsx, 'utf8')) + '\n// local edit\n';
    await writeFile(tsx, local);

    const cancelled = run(['upgrade'], 'n\n');
    assert.equal(cancelled.status, 0, cancelled.stderr);
    assert.match(cancelled.stdout, /Update src\/zerone\/Button\.css/);
    assert.match(cancelled.stdout, /Restore --color-bluesea-950 \(required by src\/zerone\/Button\.css\)/);
    assert.equal(await readFile(button, 'utf8'), before);
    assert.doesNotMatch(await readFile(tokens, 'utf8'), /--color-bluesea-950\s*:/);
    assert.equal(await readFile(join(project, 'package.json'), 'utf8'), manifest);
    assert.match(run(['status']).stdout, /^Release: v2\.1\.0$/m);

    const applied = run(['upgrade'], 'y\n');
    assert.equal(applied.status, 0, applied.stderr);
    assert.equal((applied.stdout.match(/\[y\/N\]/g) ?? []).length, 1);
    assert.match(applied.stdout, /Skip src\/zerone\/Button\.tsx \(local edits/);
    assert.match(await readFile(button, 'utf8'), /var\(--color-bluesea-950\)/);
    assert.match(await readFile(tokens, 'utf8'), /--color-bluesea-950\s*:/);
    assert.equal(await readFile(tsx, 'utf8'), local);
    assert.match(await readFile(join(project, 'package.json'), 'utf8'), new RegExp(commit));
    assert.match(run(['status']).stdout, /^Release: v9\.0\.0$/m);
    await assert.rejects(readFile(join(project, 'src/zerone/Modal.tsx')), { code: 'ENOENT' });
    const backups = join(project, '.zerone/backups');
    const upgrade = (await readdir(backups)).find(path => path.startsWith('upgrade-'));
    assert.equal(await readFile(join(backups, upgrade, 'package.json'), 'utf8'), manifest);
    assert.equal(await readFile(join(backups, upgrade, 'src/zerone/Button.css'), 'utf8'), before);
    const rerun = run(['upgrade']);
    assert.equal(rerun.status, 0, rerun.stderr);
    assert.match(rerun.stdout, /already points to v9\.0\.0[\s\S]*No files to update/);

    const customized = (await readFile(tokens, 'utf8'))
      .replace(/(--color-bluesea-600:\s*)[^;]+/, '$1#123456')
      .concat('\n:root { --bg-test-local: #abcdef; }\n');
    await writeFile(tokens, customized);
    const acceptComponent = edition === '2.0';
    const selective = run(['upgrade'], acceptComponent ? 'y\nn\ny\n' : 'n\ny\ny\n', true);
    assert.equal(selective.status, 0, selective.stderr);
    assert.equal((selective.stdout.match(/\[y\/N\]/g) ?? []).length, 3);
    assert.match(selective.stdout, /Install 1 new component\(s\)\?[\s\S]*Add 1 new token\(s\)\?[\s\S]*Apply Zerone/);
    assert.match(selective.stdout, /Keep --color-bluesea-600/);
    const newCss = await readFile(tokens, 'utf8');
    assert.match(newCss, /--color-bluesea-600:\s*#123456;/);
    assert.match(newCss, /--bg-test-local:\s*#abcdef;/);
    assert.match(newCss, /--font-weight-semibold:\s*650;/);
    const nextRecord = JSON.parse(await readFile(join(project, '.zerone/install.json'), 'utf8'));
    const newButton = await readFile(button, 'utf8');
    if (acceptComponent) {
      assert.ok(await readFile(join(project, 'src/zerone/TestCard.tsx')));
      assert.ok(nextRecord.components.includes('test-card'));
      assert.deepEqual(nextRecord.skippedTokens, ['--color-bluesea-975']);
      assert.doesNotMatch(newButton, /--color-bluesea-975/);
      assert.doesNotMatch(newCss, /--color-bluesea-975\s*:/);
    } else {
      await assert.rejects(readFile(join(project, 'src/zerone/TestCard.tsx')), { code: 'ENOENT' });
      assert.deepEqual(nextRecord.skippedComponents, ['test-card']);
      assert.match(newButton, /var\(--color-bluesea-975\)/);
      assert.match(newCss, /--color-bluesea-975:\s*#111222;/);
    }
    const repeat = run(['upgrade'], 'y\n', true);
    assert.equal(repeat.status, 0, repeat.stderr);
    assert.doesNotMatch(repeat.stdout, /Install \d+ new component|Add \d+ new token/);
    const manifestPath = join(project, '.zerone/install.json');
    const legacyInstall = JSON.parse(await readFile(manifestPath, 'utf8'));
    delete legacyInstall.release;
    await writeFile(manifestPath, JSON.stringify(legacyInstall));
    assert.match(run(['status']).stdout, /^Release: v9\.0\.0$/m);
    assert.deepEqual(JSON.parse(await readFile(manifestPath, 'utf8')), legacyInstall);
    const lock = join(project, 'package-lock.json');
    const differentCommit = 'b'.repeat(40);
    await writeFile(lock, (await readFile(lock, 'utf8')).replace(commit, differentCommit));
    assert.match(run(['status']).stdout, /^Release: unknown \(commit bbbbbbbb\)$/m);
  });
}

for (const edition of ['2.0', '2.0-lite']) {
  test(`renames project tokens and preserves those names on ${edition} CLI updates`, async (context) => {
    const project = await mkdtemp(join(tmpdir(), 'zerone-token-rename-'));
    context.after(() => rm(project, { recursive: true, force: true }));
    await writeFile(join(project, 'package.json'), '{}\n');
    const run = (args, input) => spawnSync(process.execPath, [cli, ...args], {
      cwd: project, input, encoding: 'utf8', timeout: 10000,
    });
    const add = run(['add', 'button', '--edition', edition]);
    assert.equal(add.status, 0, add.stderr);
    const tokens = join(project, 'src/zerone/zerone-tokens.css');
    const app = join(project, 'src/App.tsx');
    const original = await readFile(tokens, 'utf8');
    const appCode = `export const style = { '--color-primary-600': '#123456', color: 'var(--color-red-600)', outline: 'var(--color-primaryish-50)' };\n`;
    await writeFile(app, appCode);
    await mkdir(join(project, 'dist'));
    await writeFile(join(project, 'dist/app.css'), ':root { --color-primary-600: red; }');

    const renameArgs = ['token', 'rename', 'color/primary', 'to', 'color/bluesea', '--and', 'color/red/600', 'to', 'color/coral/600'];
    const preview = run([...renameArgs, '--dry-run']);
    assert.equal(preview.status, 0, preview.stderr);
    assert.match(preview.stdout, /Update src\/App\.tsx[\s\S]*Preview only/);
    assert.doesNotMatch(preview.stdout, /\[y\/N\]/);
    assert.equal(await readFile(tokens, 'utf8'), original);
    const cancelled = run(renameArgs, 'n\n');
    assert.equal(cancelled.status, 0, cancelled.stderr);
    assert.match(cancelled.stdout, /Token rename cancelled/);
    assert.equal(await readFile(tokens, 'utf8'), original);
    const malformed = run([...renameArgs, '--and'], 'y\n');
    assert.equal(malformed.status, 1);
    assert.match(malformed.stderr, /Use <old> to <new>/);
    const legacyPreview = run(['token', 'rename', 'color/primary', 'color/bluesea'], 'y\n');
    assert.match(legacyPreview.stdout, /Preview only/);
    assert.equal(await readFile(tokens, 'utf8'), original);
    const collision = run(['token', 'rename', 'color/primary', 'color/red', '--apply'], 'y\n');
    assert.equal(collision.status, 1);
    assert.match(collision.stderr, /would collide/);
    assert.equal(await readFile(tokens, 'utf8'), original);

    const renamed = run(renameArgs, 'y\n');
    assert.equal(renamed.status, 0, renamed.stderr);
    assert.equal((renamed.stdout.match(/\[y\/N\]/g) ?? []).length, 1);
    const [backup] = await readdir(join(project, '.zerone/backups'));
    assert.equal(await readFile(join(project, '.zerone/backups', backup, 'src/App.tsx'), 'utf8'), appCode);
    assert.match(await readFile(app, 'utf8'), /--color-bluesea-600.*--color-coral-600.*--color-primaryish-50/);
    assert.match(await readFile(join(project, 'dist/app.css'), 'utf8'), /--color-primary-600/);
    const current = await readFile(tokens, 'utf8');
    assert.match(current, /--color-bluesea-alpha-10\s*:/);
    assert.match(current, /var\(--color-bluesea-600\)/);
    assert.match(current, /--color-red-500\s*:/);
    assert.doesNotMatch(current, /--color-primary-|--color-red-600\b/);
    assert.match(run(['status']).stdout, /Locally modified files: none/);

    await rename(tokens, join(project, 'temporarily-missing.css'));
    const update = run(['update', 'zerone-tokens.css', '--edition', edition], 'y\n');
    assert.equal(update.status, 0, update.stderr);
    assert.equal(await readFile(tokens, 'utf8'), current);
    const otherEdition = edition === '2.0' ? '2.0-lite' : '2.0';
    const switched = run(['switch', '--edition', otherEdition], 'y\n');
    assert.equal(switched.status, 0, switched.stderr);
    assert.match(await readFile(tokens, 'utf8'), /--color-bluesea-600\s*:/);
  });
}

for (const command of [['update', '--all', '--edition', '2.0-lite'], ['switch', '--edition', '2.0']]) {
  test(`${command[0]} relocates tracked assets and preserves app-owned or edited files`, async (context) => {
    const project = await mkdtemp(join(tmpdir(), 'zerone-assets-migration-'));
    context.after(() => rm(project, { recursive: true, force: true }));
    await writeFile(join(project, 'package.json'), '{}\n');
    const run = (args, input) => spawnSync(process.execPath, [cli, ...args], {
      cwd: project, input, encoding: 'utf8', timeout: 10000,
    });
    const added = run(['add', 'dropzone', '--edition', '2.0-lite']);
    assert.equal(added.status, 0, added.stderr);
    const manifest = join(project, '.zerone/install.json');
    const state = JSON.parse(await readFile(manifest));
    delete state.assetRoot;
    const tracked = 'public/assets/dropzone/pictures.png';
    const edited = 'public/assets/file-attachment/docs.svg';
    const appAsset = 'public/assets/dropzone/custom.png';
    for (const legacy of [tracked, edited]) {
      const current = legacy.replace('public/assets/', 'public/assets/zerone/');
      await mkdir(dirname(join(project, legacy)), { recursive: true });
      await rename(join(project, current), join(project, legacy));
      state.files[legacy] = state.files[current];
      delete state.files[current];
    }
    const component = 'src/zerone/Dropzone.tsx';
    const oldComponent = (await readFile(join(project, component), 'utf8')).replaceAll('/assets/zerone/', '/assets/');
    await writeFile(join(project, component), oldComponent);
    state.files[component] = createHash('sha256').update(oldComponent).digest('hex');
    await writeFile(manifest, JSON.stringify(state));
    await writeFile(join(project, edited), '<svg><!-- app edit --></svg>');
    await writeFile(join(project, appAsset), 'app image');
    const picture = await readFile(join(project, tracked));

    const refused = run(['add', 'button']);
    assert.match(refused.stderr, /update --all/);
    const cancelled = run(command, 'n\n');
    assert.equal(cancelled.status, 0, cancelled.stderr);
    assert.match(cancelled.stdout, /Remove public\/assets\/dropzone\/pictures\.png/);
    assert.deepEqual(await readFile(join(project, tracked)), picture);
    await assert.rejects(readFile(join(project, 'public/assets/zerone/dropzone/pictures.png')), { code: 'ENOENT' });

    const applied = run(command, 'y\n');
    assert.equal(applied.status, 0, applied.stderr);
    await assert.rejects(readFile(join(project, tracked)), { code: 'ENOENT' });
    assert.deepEqual(await readFile(join(project, 'public/assets/zerone/dropzone/pictures.png')), picture);
    const [backup] = await readdir(join(project, '.zerone/backups'));
    assert.deepEqual(await readFile(join(project, '.zerone/backups', backup, tracked)), picture);
    assert.equal(await readFile(join(project, edited), 'utf8'), '<svg><!-- app edit --></svg>');
    assert.equal(await readFile(join(project, appAsset), 'utf8'), 'app image');
    assert.match(await readFile(join(project, component), 'utf8'), /\/assets\/zerone\/dropzone\/pictures\.png/);
    assert.equal(JSON.parse(await readFile(manifest)).assetRoot, 'public/assets/zerone');
  });
}

test('switches editions with confirmation and backs up the replaced files and install record', async (context) => {
  const project = await mkdtemp(join(tmpdir(), 'zerone-switch-'));
  context.after(() => rm(project, { recursive: true, force: true }));
  await writeFile(join(project, 'package.json'), '{}\n');
  const run = (args, input) => spawnSync(process.execPath, [cli, ...args], {
    cwd: project, input, encoding: 'utf8', timeout: 10000,
  });
  const initial = run(['init', '--edition', '2.0-lite']);
  assert.equal(initial.status, 0, initial.stderr);
  const manifest = '.zerone/install.json';
  const tokens = 'src/zerone/zerone-tokens.css';
  const tree = 'src/zerone/TreeSelect.css';
  const button = 'src/zerone/Button.tsx';
  const backups = join(project, '.zerone', 'backups');
  const liteManifest = await readFile(join(project, manifest));
  const liteTokens = await readFile(join(project, tokens));
  const switchTo = (edition, input) => run(['switch', '--edition', edition], input);

  const cancelled = switchTo('2.0', 'n\n');
  assert.equal(cancelled.status, 0, cancelled.stderr);
  assert.match(cancelled.stdout, /Replace src\/zerone\/zerone-tokens\.css[\s\S]*Switch editions\?[\s\S]*Switch cancelled/);
  assert.deepEqual(await readFile(join(project, manifest)), liteManifest);
  await assert.rejects(readdir(backups), { code: 'ENOENT' });

  await writeFile(join(project, tokens), '/* local CSS */\n');
  const conflict = switchTo('2.0', 'y\n');
  assert.equal(conflict.status, 1);
  assert.match(conflict.stderr, /src\/zerone\/zerone-tokens\.css/);
  assert.equal(await readFile(join(project, tokens), 'utf8'), '/* local CSS */\n');
  assert.deepEqual(await readFile(join(project, manifest)), liteManifest);
  await writeFile(join(project, tokens), liteTokens);

  const treeCss = await readFile(join(project, tree), 'utf8');
  const changedSelector = treeCss.replace(/\.tree ul\b/, '.treeul');
  assert.notEqual(changedSelector, treeCss);
  await writeFile(join(project, tree), changedSelector);
  const selectorConflict = switchTo('2.0', 'y\n');
  assert.equal(selectorConflict.status, 1);
  assert.match(selectorConflict.stderr, /src\/zerone\/TreeSelect\.css/);
  assert.equal(await readFile(join(project, tree), 'utf8'), changedSelector);
  const formattedTree = await format(treeCss, { parser: 'css', endOfLine: 'crlf' });
  const buttonSource = await readFile(join(project, button), 'utf8');
  const formattedButton = await format(buttonSource, { parser: 'typescript', endOfLine: 'crlf' });
  assert.notEqual(formattedTree, treeCss);
  assert.notEqual(formattedButton, buttonSource);
  await writeFile(join(project, tree), formattedTree);
  await writeFile(join(project, button), formattedButton);

  const switched = switchTo('2.0', 'y\n');
  assert.equal(switched.status, 0, switched.stderr);
  const [backup] = await readdir(backups);
  assert.match(backup, /^switch-/);
  assert.deepEqual(await readFile(join(backups, backup, manifest)), liteManifest);
  assert.deepEqual(await readFile(join(backups, backup, tokens)), liteTokens);
  assert.equal(await readFile(join(backups, backup, tree), 'utf8'), formattedTree);
  assert.equal(await readFile(join(backups, backup, button), 'utf8'), formattedButton);
  assert.match(run(['status']).stdout, /^Edition: 2\.0$/m);
  assert.match(switchTo('2.0').stdout, /already uses Zerone 2\.0/);
  assert.deepEqual(await readFile(join(project, tokens)), await readFile(new URL('../editions/2.0/zerone-tokens.css', import.meta.url)));

  const formattedFullTree = await format(await readFile(join(project, tree), 'utf8'), { parser: 'css' });
  await writeFile(join(project, tree), formattedFullTree);
  const switchedBack = switchTo('2.0-lite', 'y\n');
  assert.equal(switchedBack.status, 0, switchedBack.stderr);
  assert.match(run(['status']).stdout, /^Edition: 2\.0-lite$/m);
  assert.deepEqual(await readFile(join(project, tokens)), liteTokens);
  assert.equal(await readFile(join(project, tree), 'utf8'), treeCss);
});

for (const edition of ['2.0', '2.0-lite']) {
  test(`lists, selectively installs, and reports ${edition} components`, async (context) => {
    const project = await mkdtemp(join(tmpdir(), 'zerone-selective-install-'));
    context.after(() => rm(project, { recursive: true, force: true }));
    const run = (args, input) => spawnSync(process.execPath, [cli, ...args], {
      cwd: project, input, encoding: 'utf8', timeout: 10000,
    });
    const list = run(['list', '--edition', edition]);
    assert.equal(list.status, 0, list.stderr);
    assert.match(list.stdout, /^button$/m);
    assert.match(list.stdout, /^modal$/m);
    assert.match(list.stdout, /^text-input$/m);
    assert.doesNotMatch(list.stdout, /^(lucide-icon-data|embedded-svg)$/m);

    await writeFile(join(project, 'package.json'), '{}\n');
    assert.match(run(['status']).stdout, /No Zerone installation/);
    const missingEdition = run(['add', 'button']);
    assert.equal(missingEdition.status, 1);
    assert.match(missingEdition.stderr, /Choose --edition/);
    const unknownComponent = run(['add', 'button', 'unknown-component', '--edition', edition]);
    assert.equal(unknownComponent.status, 1);
    assert.match(unknownComponent.stderr, /Unknown component unknown-component/);
    const from = (file) => new URL(`../editions/${edition}/${file}`, import.meta.url);
    const installed = (file) => join(project, 'src', 'zerone', file);
    await assert.rejects(readFile(installed('Button.tsx')), { code: 'ENOENT' });

    const add = run(['add', 'button', 'modal', '--edition', edition]);
    assert.equal(add.status, 0, add.stderr);
    for (const file of ['Button.tsx', 'Button.css', 'Modal.tsx', 'Modal.css', 'CloseButton.tsx', 'CloseButton.css', 'Icon.tsx', 'zerone-tokens.css', 'zerone-typography.css']) {
      assert.deepEqual(await readFile(installed(file)), await readFile(from(file)));
    }
    await assert.rejects(readFile(installed('Accordion.tsx')), { code: 'ENOENT' });
    const status = run(['status']);
    assert.equal(status.status, 0, status.stderr);
    assert.match(status.stdout, /Installation: selected components/);
    assert.match(status.stdout, /Selected components: button, modal/);
    assert.match(status.stdout, /Locally modified files: none/);

    const tokens = await readFile(installed('zerone-tokens.css'), 'utf8');
    const edited = `${tokens}\n/* project's custom theme */\n`;
    await writeFile(installed('zerone-tokens.css'), edited);
    const assets = run(['add', 'dropzone', 'loading']);
    assert.equal(assets.status, 0, assets.stderr);
    assert.deepEqual(await readFile(join(project, 'public/assets/zerone/dropzone/pictures.png')), await readFile(from('public/assets/zerone/dropzone/pictures.png')));
    assert.deepEqual(await readFile(installed('Loading.tsx')), await readFile(from('Loading.tsx')));
    await assert.rejects(readFile(join(project, 'public/assets/zerone/components-lm/loading-xl.svg')), { code: 'ENOENT' });
    assert.equal(await readFile(installed('zerone-tokens.css'), 'utf8'), edited);
    assert.match(run(['status']).stdout, /Locally modified files: src\/zerone\/zerone-tokens\.css/);
    const otherEdition = edition === '2.0' ? '2.0-lite' : '2.0';
    assert.equal(run(['add', 'accordion', '--edition', otherEdition]).status, 1);
    assert.match(run(['update', 'Accordion.tsx', '--edition', edition], 'y\n').stderr, /outside this installation/);

    await rm(installed('CloseButton.css'));
    assert.match(run(['status']).stdout, /Missing tracked files: src\/zerone\/CloseButton\.css/);
    const update = run(['update', '--all', '--edition', edition], 'y\n');
    assert.equal(update.status, 0, update.stderr);
    assert.match(update.stdout, /1 files updated/);
    assert.deepEqual(await readFile(installed('CloseButton.css')), await readFile(from('CloseButton.css')));
    await assert.rejects(readFile(installed('Accordion.tsx')), { code: 'ENOENT' });
    assert.equal(await readFile(installed('zerone-tokens.css'), 'utf8'), edited);
    assert.match(run(['add', 'button']).stdout, /0 files added/);

    await writeFile(installed('zerone-tokens.css'), tokens);
    const switched = run(['switch', '--edition', otherEdition], 'y\n');
    assert.equal(switched.status, 0, switched.stderr);
    assert.match(run(['status']).stdout, /Selected components: button, dropzone, loading, modal/);
    await assert.rejects(readFile(installed('Accordion.tsx')), { code: 'ENOENT' });
  });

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

  test(`updates multiple ${edition} files with one confirmation and backup`, async (context) => {
    const project = await mkdtemp(join(tmpdir(), 'zerone-batch-update-test-'));
    context.after(() => rm(project, { recursive: true, force: true }));
    await writeFile(join(project, 'package.json'), '{"name":"test-app"}\n');
    const run = (args, input) => spawnSync(process.execPath, [cli, ...args, '--edition', edition], {
      cwd: project, input, encoding: 'utf8', timeout: 10000,
    });
    const initial = run(['init']);
    assert.equal(initial.status, 0, initial.stderr);

    const backups = join(project, '.zerone', 'backups');
    const files = ['Button.tsx', 'Button.css', 'zerone-typography.css'];
    const relativePaths = files.map((name) => `src/zerone/${name}`);
    const originals = files.map((name) => `/* previous ${name} */\n`);
    const statePath = join(project, '.zerone', 'install.json');
    const state = JSON.parse(await readFile(statePath));
    for (const [index, path] of relativePaths.entries()) {
      await writeFile(join(project, path), originals[index]);
      state.files[path] = createHash('sha256').update(originals[index]).digest('hex');
    }
    await writeFile(statePath, JSON.stringify(state));

    const invalid = run(['update', 'Button.tsx', 'Missing.css'], 'y\n');
    assert.equal(invalid.status, 1);
    assert.match(invalid.stderr, /does not ship Missing\.css/);
    assert.doesNotMatch(invalid.stdout, /Apply these updates/);
    const mixed = run(['update', '--all', 'Button.tsx', 'Button.css'], 'y\n');
    assert.equal(mixed.status, 1);

    const args = ['update', 'Button.tsx', 'src/zerone/Button.css', 'src/zerone/Button.tsx'];
    const cancelled = run(args, 'n\n');
    assert.equal(cancelled.status, 0, cancelled.stderr);
    assert.match(cancelled.stdout, /Update cancelled/);
    for (const [index, path] of relativePaths.entries()) {
      assert.equal(await readFile(join(project, path), 'utf8'), originals[index]);
    }
    await assert.rejects(readdir(backups), { code: 'ENOENT' });

    const updated = run(args, 'y\n');
    assert.equal(updated.status, 0, updated.stderr);
    assert.equal([...updated.stdout.matchAll(/Apply these updates\?/g)].length, 1);
    assert.match(updated.stdout, /2 files updated/);
    const backupNames = await readdir(backups);
    assert.equal(backupNames.length, 1);
    for (const [index, file] of files.slice(0, 2).entries()) {
      const path = relativePaths[index];
      assert.deepEqual(await readFile(join(project, path)), await readFile(new URL(`../editions/${edition}/${file}`, import.meta.url)));
      assert.equal(await readFile(join(backups, backupNames[0], path), 'utf8'), originals[index]);
    }
    assert.equal(await readFile(join(project, relativePaths[2]), 'utf8'), originals[2]);
    assert.match(run(args, 'y\n').stdout, /No files to update/);
  });
}
