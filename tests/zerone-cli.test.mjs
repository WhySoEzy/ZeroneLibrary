import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { format } from 'prettier';
import skillBaseline from '../scripts/zerone-skill-baseline.json' with { type: 'json' };

const cli = fileURLToPath(new URL('../scripts/zerone.mjs', import.meta.url));

test('skill install works without an app, preserves edits and only writes the chosen skill', async context => {
  const project = await mkdtemp(join(tmpdir(), 'zerone-skill-'));
  context.after(() => rm(project, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [cli, 'skill', 'install', ...args], { cwd: project, encoding: 'utf8' });
  for (const args of [['../other'], ['--edition', '2.0'], ['claude', 'extra']]) assert.equal(run(...args).status, 1);
  assert.deepEqual(await readdir(project), []);
  for (const [folder, args] of [['.agents', []], ['.claude', ['claude']]]) {
    const root = join(project, folder, 'skills', 'zerone-library');
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    assert.match(run(...args).stdout, /already installed/);
    for (const name of Object.keys(skillBaseline.files)) {
      const source = name === 'LICENSE' ? name : name.startsWith('assets/') ? name.replace('assets/', 'editions/') : 'skills/zerone-library/' + name;
      assert.deepEqual(await readFile(join(root, name)), await readFile(new URL('../' + source, import.meta.url)), name);
    }
    const edited = join(root, 'assets/2.0-lite/zerone-typography.css');
    await writeFile(edited, 'custom');
    await rm(join(root, 'SKILL.md'));
    assert.match(run(...args).stderr, /Existing file differs/);
    assert.equal(await readFile(edited, 'utf8'), 'custom');
    assert(!(await readdir(root)).includes('SKILL.md'));
  }
  assert.deepEqual((await readdir(project)).sort(), ['.agents', '.claude', '.zerone']);
});

for (const edition of ['2.0', '2.0-lite']) {
  test(`update removes only an unmodified unreferenced old icon catalog in ${edition}`, async context => {
    const project = await mkdtemp(join(tmpdir(), 'zerone-icon-migration-'));
    context.after(() => rm(project, { recursive: true, force: true }));
    await writeFile(join(project, 'package.json'), '{}');
    const run = (args, input = '') => spawnSync(process.execPath, [cli, ...args], { cwd: project, input, encoding: 'utf8' });
    assert.equal(run(['add', 'dropdown', '--edition', edition]).status, 0);
    const stateFile = join(project, '.zerone/install.json');
    const catalog = 'src/zerone/LucideIconData.tsx';
    const contents = 'export const lucideSvg = {};\n';
    await writeFile(join(project, catalog), contents);
    const state = JSON.parse(await readFile(stateFile, 'utf8'));
    state.files[catalog] = createHash('sha256').update(contents).digest('hex');
    await writeFile(stateFile, JSON.stringify(state));
    await writeFile(join(project, 'src/App.tsx'), `export { lucideSvg } from './zerone/LucideIconData';\n`);
    const flags = ['update', '--all', '--edition', edition];
    const retained = run(flags, 'y\n');
    assert.equal(retained.status, 0, retained.stderr);
    assert.equal(await readFile(join(project, catalog), 'utf8'), contents);
    await writeFile(join(project, 'src/App.tsx'), `export { Dropdown } from './zerone/Dropdown';\n`);
    const removed = run(flags, 'y\n');
    assert.equal(removed.status, 0, removed.stderr);
    assert.match(removed.stdout, /Remove .*LucideIconData\.tsx/);
    await assert.rejects(readFile(join(project, catalog)), { code: 'ENOENT' });
    assert.ok(!Object.hasOwn(JSON.parse(await readFile(stateFile, 'utf8')).files, catalog));
  });

  test(`update removes only an unmodified unreferenced old button profile in ${edition}`, async context => {
    const project = await mkdtemp(join(tmpdir(), 'zerone-button-migration-'));
    context.after(() => rm(project, { recursive: true, force: true }));
    await writeFile(join(project, 'package.json'), '{}');
    const run = (args, input = '') => spawnSync(process.execPath, [cli, ...args], { cwd: project, input, encoding: 'utf8' });
    assert.equal(run(['add', 'button', '--edition', edition]).status, 0);
    const stateFile = join(project, '.zerone/install.json');
    const flags = ['update', '--all', '--edition', edition];
    const profile = 'src/zerone/Button.profile.css';
    const css = '/* legacy profile */';
    await assert.rejects(readFile(join(project, profile)), { code: 'ENOENT' });
    const manifest = JSON.parse(await readFile(stateFile, 'utf8'));
    manifest.files[profile] = createHash('sha256').update(css).digest('hex');
    await writeFile(stateFile, JSON.stringify(manifest));
    await writeFile(join(project, profile), css);
    await writeFile(join(project, 'src/app.css'), '@import "./zerone/Button.profile.css";');
    assert.equal(run(flags, 'y\n').status, 0);
    assert.equal(await readFile(join(project, profile), 'utf8'), css);
    await writeFile(join(project, 'src/app.css'), '');
    await writeFile(join(project, profile), css + '/* custom */');
    assert.equal(run(flags, 'y\n').status, 0);
    assert.equal(await readFile(join(project, profile), 'utf8'), css + '/* custom */');
    await writeFile(join(project, profile), css);
    assert.equal(run(flags, 'y\n').status, 0);
    await assert.rejects(readFile(join(project, profile)), { code: 'ENOENT' });
  });

  test(`individual installs include Usage dependencies in ${edition}`, async context => {
    const buttons = ['Button.tsx', 'Button.css'];
    const footer = ['ButtonGroup.tsx', 'ButtonGroup.css', ...buttons];
    const lucide = ['LucideIcon.tsx', 'LucideIconBase.tsx'];
    const cases = {
      'app-navbar': lucide,
      button: ['Icon.tsx', 'EmbeddedSvg.tsx'],
      'button-group': [...buttons, 'Icon.tsx', 'EmbeddedSvg.tsx'],
      drawer: footer,
      'inline-content': ['Icon.tsx', 'EmbeddedSvg.tsx'],
      modal: footer,
      'text-input': lucide,
    };
    for (const [name, dependencies] of Object.entries(cases)) {
      const project = await mkdtemp(join(tmpdir(), 'zerone-usage-'));
      context.after(() => rm(project, { recursive: true, force: true }));
      await writeFile(join(project, 'package.json'), '{}');
      const result = spawnSync(process.execPath, [cli, 'add', name, '--edition', edition], {
        cwd: project, encoding: 'utf8',
      });
      assert.equal(result.status, 0, result.stderr);
      const installed = await readdir(join(project, 'src/zerone'));
      for (const file of dependencies) assert.ok(installed.includes(file), `${name} needs ${file}`);
      assert.ok(!installed.includes('LucideIconData.tsx'), 'legacy SVG catalog must stay out');
      const manifest = JSON.parse(await readFile(join(project, 'package.json'), 'utf8'));
      assert.ok(manifest.dependencies?.['lucide-react'], `${name} records Lucide as a project dependency`);
      assert.ok(!installed.includes('Chart.tsx'), 'unrelated components must stay out');
    }
  });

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
    assert.match(await readFile(join(source, 'TreeSelect.css'), 'utf8'), /\.zr-tree-support-item/);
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
    'export const Markup = () => <span className="zr-tooltip-body" />;',
  ].join('\n'));
  const tokens = join(project, 'src/zerone/zerone-tokens.css');
  const manifest = join(project, '.zerone/install.json');
  const before = await readFile(tokens, 'utf8');
  const originalManifest = await readFile(manifest, 'utf8');
  const output = run(['prune', '--verbose', '--apply'], 'y\n');
  for (const name of ['button', 'calendar', 'drawer', 'sidebar', 'table']) {
    assert.ok(output.split('\n').includes(`  Remove component ${name}`), `${name} should be pruned`);
  }
  for (const file of ['Button.css', 'Calendar.tsx', 'Drawer.tsx', 'Sidebar.tsx', 'Table.tsx']) {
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
  assert.ok(await readFile(join(project, 'src/zerone/Button.css')));
  assert.match(run(['prune', 'undo'], 'y\n'), /No applied prune to undo/);
  run(['prune', '--apply'], 'y\n');
  run(['update', '--all', '--edition', '2.0'], 'y\n');
  await assert.rejects(readFile(join(project, 'src/zerone', 'Button.css')), { code: 'ENOENT' });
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
    const preview = run(['prune','--verbose']);
    assert.match(preview, /Remove component avatar/);
    assert.match(preview, /Remove component button-group$/m);
    assert.doesNotMatch(preview, /Remove component (?:modal|close-button|button)$/m);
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
    await assert.rejects(readFile(join(project, 'src/zerone/ButtonGroup.tsx')), { code: 'ENOENT' });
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
  test('recover a manual folder rename safely for ' + edition, async context => {
    const cwd = await mkdtemp(join(tmpdir(), 'zerone-recover-'));
    context.after(() => rm(cwd, { recursive: true, force: true }));
    const at = path => join(cwd, path);
    const read = path => readFile(at(path), 'utf8');
    const run = (args, input = 'y\n', expected = 0) => {
      const result = spawnSync(process.execPath, [cli, ...args], { cwd, input, encoding: 'utf8' });
      assert.equal(result.status, expected, result.stderr + result.stdout.slice(-200));
      return result.stdout;
    };
    await writeFile(at('package.json'), '{}');
    run(['add', 'button', 'brand-logo', '--edition', edition]);
    const original = await read('.zerone/install.json');
    const app = [
      "import { Button } from '@/zerone/Button';",
      "import './zerone/zerone-tokens.css';",
      "import './zerone/zerone-typography.css';",
      "const logo = '/assets/zerone/brand/default-logo.svg';",
      "const lazy = import('./zerone/BrandLogo');",
    ].join('\n');
    await writeFile(at('src/App.tsx'), app);
    await mkdir(at('src/shared'));
    const dest = 'src/shared/sea';
    const move = ['move', dest];
    await rename(at('src/zerone'), at(dest));
    run(['move','src/missing'], 'y\n', 1);
    await rename(at(dest + '/Button.css'), at(dest + '/Button.bak'));
    assert.match(run(['status']), /No verified folder/);
    run(move, 'y\n', 1);
    await rename(at(dest + '/Button.bak'), at(dest + '/Button.css'));
    for (const name of ['Button.tsx', 'zerone-tokens.css', 'custom.css']) {
      const file = dest + '/' + name;
      const content = name === 'custom.css' ? '' : await read(file);
      await writeFile(at(file), content + '\n/* local */');
    }
    await cp(at(dest), at('src/copy'), { recursive: true });
    assert.match(run(['status']), /Multiple matches/);
    await rename(at('src/copy'), at('src/zerone'));
    run(move, 'y\n', 1);
    await rename(at('src/zerone'), at('saved-copy'));
    if (edition === '2.0-lite') await rename(at('public/assets/zerone'), at('public/assets/sea'));
    assert.match(run(['status']), /npx zerone move src\/shared\/sea --dry-run/);
    assert.match(run([...move,'--dry-run']), /manually renamed/);
    run(move, 'n\n');
    assert.equal(await read('.zerone/install.json'), original);
    assert.equal(await read('src/App.tsx'), app);
    run(move);
    assert.equal(await read('src/App.tsx'), app.replace('/assets/zerone/', '/assets/sea/').replaceAll('/zerone/', '/shared/sea/'));
    assert.match(await read(dest + '/BrandLogo.tsx'), /\/assets\/sea\//);
    assert.ok(await read('public/assets/sea/brand/default-logo.svg'));
    const status = run(['status']);
    assert.match(status, /Locally modified files: .*Button.tsx/);
    assert.match(status, /Locally modified files: .*zerone-tokens.css/);
    assert.doesNotMatch(status, /Missing tracked files|Locally modified files: .*BrandLogo/);
    run(['add', 'modal']);
    assert.ok(await read(dest + '/Modal.tsx'));
    for (const name of ['Button.tsx', 'zerone-tokens.css', 'custom.css']) {
      assert.equal(await read(dest + '/' + name), await read('saved-copy/' + name));
    }
    await assert.rejects(readdir(at('src/zerone')), { code: 'ENOENT' });
  });

  test('custom paths, move and maintenance for ' + edition, async context => {
    const root = await mkdtemp(join(tmpdir(), 'zerone-paths-'));
    context.after(() => rm(root, { recursive: true, force: true }));
    const app = join(root, 'app');
    await mkdir(app);
    await writeFile(join(app, 'package.json'), JSON.stringify({
      devDependencies: { 'zerone-library-source': 'github:WhySoEzy/ZeroneLibrary#v2.1.0' },
    }));
    const invoke = await releaseFixture(root, app, edition, 'a'.repeat(40));
    const run = (args, input = 'y\n') => {
      const result = invoke(args, input);
      assert.equal(result.status, 0, result.stderr + result.stdout.slice(-300));
      return result.stdout;
    };
    const read = path => readFile(join(app, path), 'utf8');
    const install = () => read('.zerone/install.json').then(JSON.parse);
    const flags = ['--edition', edition];
    run(['add', 'button', 'brand-logo', 'avatar', ...flags, '--path', 'src/blue']);
    assert.deepEqual((await install()).paths, { components: 'src/blue', assets: 'public/assets/blue' });
    assert.match(await read('src/blue/BrandLogo.tsx'), /\/assets\/blue\//);
    assert.match(await read('src/blue/EmbeddedSvg.tsx'), /\/assets\/blue\//);
    assert.match(run(['status']), /Components: src\/blue/);
    assert.notEqual(invoke(['add','modal','--path','src/other']).status, 0);
    run(['add', 'modal']);
    await writeFile(join(app, 'src/App.tsx'), [
      "import './blue/zerone-tokens.css';",
      "import { Modal } from '@/blue/Modal';",
      "export { Button } from './blue/Button';",
      "const lazy = import('./blue/BrandLogo');",
      "const logo = '/assets/blue/brand/default-logo.svg';",
      "const mine = '/assets/blue/custom.svg';",
      "const remote = 'https://example.com/assets/blue/brand/default-logo.svg';",
    ].join('\n'));
    const custom = (await read('src/blue/Button.tsx')) + '\n// user edit\n';
    await writeFile(join(app, 'src/blue/Button.tsx'), custom);
    const before = await read('.zerone/install.json');
    run(['move','src/shared/sea','--dry-run']);
    run(['move','src/shared/sea'],'n\n');
    assert.equal(await read('.zerone/install.json'), before);
    run(['move','src/shared/sea']);
    const code = await read('src/App.tsx');
    assert.match(code, /@\/shared\/sea\/Modal/);
    assert.match(code, /'\.\/shared\/sea\/Button'/);
    assert.match(code, /'\.\/shared\/sea\/BrandLogo'/);
    assert.match(code, /'\.\/shared\/sea\/zerone-tokens.css'/);
    assert.match(code, /'\/assets\/sea\/brand\//);
    assert.ok(code.includes('/assets/blue/custom.svg'));
    assert.match(code, /https:\/\/example.com\/assets\/blue\//);
    assert.equal(await read('src/shared/sea/Button.tsx'), custom);
    assert.match(await read('src/shared/sea/BrandLogo.tsx'), /\/assets\/sea\//);
    assert.ok(await read('public/assets/sea/brand/default-logo.svg'));
    const backup = (await readdir(join(app, '.zerone/backups'))).find(name => name.startsWith('move-'));
    assert.equal(await read('.zerone/backups/' + backup + '/src/blue/Button.tsx'), custom);
    assert.match(run(['status']), /Locally modified files: src\/shared\/sea\/Button.tsx/);
    run(['update', 'Button.css', 'src/shared/sea/Modal.tsx', ...flags]);
    run(['update','--all', ...flags]);
    run(['token','rename','color/primary','to','color/sea']);
    assert.match(await read('src/shared/sea/zerone-tokens.css'), /--color-sea-700/);
    assert.match(run(['prune','--apply','--verbose']), /Remove component avatar/);
    run(['prune','undo']);
    assert.ok(await read('src/shared/sea/Avatar.tsx'));
    run(['prune','--apply']);
    run(['token','group','add','color/sea','--and','color/red']);
    run(['add','avatar']);
    assert.match(run(['upgrade']), /Skip src\/shared\/sea\/Button.tsx/);
    assert.equal(await read('src/shared/sea/Button.tsx'), custom);
    assert.match(await read('src/shared/sea/Button.css'), /--color-sea-950/);
    for (const old of ['src/blue','src/zerone','public/assets/blue','public/assets/zerone']) {
      await assert.rejects(readdir(join(app, old)), { code: 'ENOENT' });
    }
  });

  test('full install, switch and collision protection at custom paths ' + edition, async context => {
    const cwd = await mkdtemp(join(tmpdir(), 'zerone-full-path-'));
    context.after(() => rm(cwd, { recursive: true, force: true }));
    await writeFile(join(cwd, 'package.json'), '{}');
    const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, input: 'y\n', encoding: 'utf8' });
    const init = ['init','--edition',edition,'--path'];
    for (const path of ['src/../app','src','src/.git','src/CON','C:/x','src/node_modules/ui','src//app']) {
      assert.equal(run(...init, path).status, 1);
    }
    const result = run(...init, 'src\\acme');
    assert.equal(result.status, 0, result.stderr);
    const other = edition === '2.0' ? '2.0-lite' : '2.0';
    await writeFile(join(cwd, 'src/App.tsx'), "import { BrandLogo } from './acme/BrandLogo';");
    assert.equal(run('prune','--apply').status, 0);
    assert.equal(run('move','src/moved').status, 0);
    const undo = run('prune','undo');
    assert.equal(undo.status, 0, undo.stderr);
    assert.ok(await readFile(join(cwd, 'src/moved/Avatar.tsx')));
    assert.equal(run('move','src/acme').status, 0);
    await mkdir(join(cwd, 'src/taken'));
    await writeFile(join(cwd, 'src/taken/README.md'), 'mine');
    assert.equal(run('move', 'src/taken').status, 1);
    assert.equal(run('move', 'src/acme/nested').status, 1);
    assert.equal(run('switch', '--edition', other).status, 0);
    assert.match(run('status').stdout, /Locally modified files: none/);
    assert.equal(JSON.parse(await readFile(join(cwd, '.zerone/install.json'))).edition, other);
    assert.equal(run('move','src/zerone').status, 0);
    assert.match(run('status').stdout, /Locally modified files: none/);
    assert.equal(run('init','--edition',other).status, 0);
    await assert.rejects(readdir(join(cwd,'src/acme')), { code: 'ENOENT' });
  });
}

test('first folder prompt supports cancel, default, custom and reuse', async context => {
  const cwd = await mkdtemp(join(tmpdir(), 'zerone-prompt-'));
  context.after(() => rm(cwd, { recursive: true, force: true }));
  await writeFile(join(cwd, 'package.json'), '{}');
  const tty = 'data:text/javascript,' + encodeURIComponent(
    'delete process.env.CI; process.stdin.isTTY = process.stdout.isTTY = true;'
  );
  function run(args, input) {
    const result = spawnSync(process.execPath, ['--import', tty, cli, ...args], { cwd, input, encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  }
  assert.match(run(['init','--edition','2.0'], '\nn\n'), /src\/zerone/);
  assert.deepEqual(await readdir(cwd), ['package.json']);
  assert.match(run(['add','modal','--edition','2.0-lite'], 'studio\ny\n'), /public\/assets\/studio/);
  assert.doesNotMatch(run(['add','avatar'], ''), /Folder name/);
  assert.ok(await readFile(join(cwd, 'src/studio/Avatar.tsx')));
});

test('upgrade stops on a missing public release', async context => {
  const { githubReleaseTarget } = await import('../scripts/zerone-upgrade.mjs');
  context.mock.method(globalThis, 'fetch', async () => new Response(null, {status:404}));
  await assert.rejects(githubReleaseTarget(), /HTTP 404/);
});

async function releaseFixture(root, project, edition, commit) {
  const npm = join(root, 'npm-cli.js');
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
cpSync(join(process.env.ZERONE_TEST_SOURCE, 'editions'), join(candidate, 'editions'), { recursive: true });
cpSync(join(process.env.ZERONE_TEST_SOURCE, 'skills'), join(candidate, 'skills'), { recursive: true });
const skill = join(candidate, 'skills', 'zerone-library');
appendFileSync(join(skill, 'agents/openai.yaml'), '\\n# Updated metadata\\n');
appendFileSync(join(skill, 'SKILL.md'), '\\nRelease skill instructions.\\n');
writeFileSync(join(skill, 'references', 'upgrade-example.md'), '# New release reference\\n');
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
  return (args, input, additions = false, online = false) => spawnSync(process.execPath, ['--import', mockRelease, cli, ...args], {
    cwd: project, input, encoding: 'utf8', timeout: 15000,
    env: { ...process.env, npm_execpath: npm, ZERONE_TEST_SOURCE: fileURLToPath(new URL('../', import.meta.url)), ZERONE_TEST_ADDITIONS: additions ? '1' : '',
      // Exercise both CI and interactive status using only the mocked release API.
      CI: online ? '0' : '1', GITHUB_ACTIONS: '0', CONTINUOUS_INTEGRATION: '0',
      ZERONE_NO_UPDATE_NOTIFIER: '0', NO_UPDATE_NOTIFIER: '0', npm_config_offline: 'false',
      HOME: root, USERPROFILE: root },
  });
}

test('standalone update without a manifest recognizes historical metadata and preserves unknown edits', async context => {
  const root = await mkdtemp(join(tmpdir(), 'zerone-legacy-skill-'));
  context.after(() => rm(root, { recursive: true, force: true }));
  const project = join(root, 'app');
  const skill = join(project, '.agents/skills/zerone-library');
  await mkdir(join(skill, 'agents'), { recursive: true });
  const metadata = join(skill, 'agents/openai.yaml');
  await writeFile(metadata, 'interface:\r\n  display_name: zerone-library\r\n');
  await writeFile(join(skill, 'SKILL.md'), 'Personal instructions');
  const run = await releaseFixture(root, project, '2.0', 'a'.repeat(40));
  const result = run(['skill', 'update'], 'y\n');
  assert.equal(result.status, 0, result.stderr);
  assert.match(await readFile(metadata, 'utf8'), /Updated metadata/);
  assert.equal(await readFile(join(skill, 'SKILL.md'), 'utf8'), 'Personal instructions');
});

for (const [agent, args] of [['agents', []], ['claude', ['claude']]]) {
  test(`standalone skill update for ${agent} backs up changes and preserves edits`, async context => {
    const root = await mkdtemp(join(tmpdir(), 'zerone-skill-update-'));
    context.after(() => rm(root, { recursive: true, force: true }));
    const project = join(root, 'app');
    await mkdir(project);
    const run = await releaseFixture(root, project, '2.0', 'a'.repeat(40));
    const update = ['skill', 'update', ...args];
    assert.match(run(update).stderr, /No Skill/);
    assert.equal(run(['skill', 'install', ...args]).status, 0);
    const path = `.${agent}/skills/zerone-library`;
    const skill = join(project, path, 'SKILL.md');
    const original = await readFile(skill);
    const reference = join(project, path, 'references/upgrade-example.md');
    assert.match(run(update, 'n\n').stdout, /cancelled/);
    assert.deepEqual(await readFile(skill), original);
    const applied = run(update, 'y\n');
    assert.equal(applied.status, 0, applied.stderr);
    assert.match(await readFile(skill, 'utf8'), /Release skill instructions/);
    assert.match(await readFile(reference, 'utf8'), /New release reference/);
    const backups = join(project, '.zerone/backups');
    const [backup] = await readdir(backups);
    assert.deepEqual(await readFile(join(backups, backup, path, 'SKILL.md')), original);
    assert.match(run(update).stdout, /up to date/);
    await writeFile(skill, 'custom');
    await rm(reference);
    assert.match(run(update, 'y\n').stdout, /Skip .*SKILL.md/);
    assert.equal(await readFile(skill, 'utf8'), 'custom');
    const skipped = run([...update, '--yes', '--json']);
    assert.equal(skipped.status, 0, skipped.stderr);
    const report = JSON.parse(skipped.stdout);
    assert.equal(report.summary.outcome, 'skipped');
    assert.equal(report.summary.complete, false);
    assert.deepEqual(report.skipped, [path + '/SKILL.md']);
    const strict = run([...update, '--yes', '--strict', '--json']);
    assert.equal(strict.status, 1);
    assert.equal(JSON.parse(strict.stdout).ok, false);
    assert.deepEqual(JSON.parse(strict.stdout).skipped, report.skipped);
    assert.match(await readFile(reference, 'utf8'), /New release reference/);
    assert.deepEqual((await readdir(project)).sort(), ['.' + agent, '.zerone']);
  });
}

for (const edition of ['2.0', '2.0-lite']) {
  test(`upgrades the CLI and selected ${edition} files after one confirmation`, async context => {
    const root = await mkdtemp(join(tmpdir(), 'zerone-upgrade-test-'));
    context.after(() => rm(root, { recursive: true, force: true }));
    const project = join(root, 'app');
    await mkdir(project);
    const oldSpec = 'github:WhySoEzy/ZeroneLibrary#v2.1.0';
    let manifest = JSON.stringify({ devDependencies: { 'zerone-library-source': oldSpec } });
    await writeFile(join(project, 'package.json'), manifest);
    const commit = 'a'.repeat(40);
    const run = await releaseFixture(root, project, edition, commit);
    assert.equal(run(['add', 'button', '--edition', edition]).status, 0);
    manifest = await readFile(join(project, 'package.json'), 'utf8');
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

    const registeredSkills = ['.agents', '.claude'].map(agent => join(project, agent, 'skills', 'zerone-library'));
    const originalSkill = (await readFile(new URL('../skills/zerone-library/SKILL.md', import.meta.url), 'utf8')).replace(/\r?\n/g, '\r\n');
    const editedSkill = `${originalSkill}\nLocal Claude instructions.\n`;
    for (const directory of registeredSkills) await mkdir(directory, { recursive: true });
    await writeFile(join(registeredSkills[0], 'SKILL.md'), originalSkill);
    await writeFile(join(registeredSkills[1], 'SKILL.md'), editedSkill);
    await writeFile(join(registeredSkills[1], 'LOCAL.md'), 'User reference.');
    const managedRoot = join(project, 'skills', 'zerone-library');
    if (edition === '2.0') {
      await mkdir(managedRoot, { recursive: true });
      await writeFile(join(managedRoot, 'SKILL.md'), originalSkill);
    }

    const cancelled = run(['upgrade'], 'n\n');
    assert.equal(cancelled.status, 0, cancelled.stderr);
    assert.match(cancelled.stdout, /Update src\/zerone\/Button\.css/);
    assert.match(cancelled.stdout, /Restore --color-bluesea-950 \(required by src\/zerone\/Button\.css\)/);
    assert.equal(await readFile(button, 'utf8'), before);
    assert.doesNotMatch(await readFile(tokens, 'utf8'), /--color-bluesea-950\s*:/);
    assert.equal(await readFile(join(project, 'package.json'), 'utf8'), manifest);
    assert.match(run(['status']).stdout, /^Release: v2\.1\.0$/m);
    assert.equal(await readFile(join(registeredSkills[0], 'SKILL.md'), 'utf8'), originalSkill);

    const applied = run(['upgrade'], 'y\n');
    assert.equal(applied.status, 0, applied.stderr);
    assert.equal((applied.stdout.match(/\[y\/N\]/g) ?? []).length, 1);
    assert.match(applied.stdout, /Skip src\/zerone\/Button\.tsx \(local edits/);
    assert.match(await readFile(button, 'utf8'), /var\(--color-bluesea-950\)/);
    assert.match(await readFile(tokens, 'utf8'), /--color-bluesea-950\s*:/);
    assert.equal(await readFile(tsx, 'utf8'), local);
    assert.match(await readFile(join(registeredSkills[0], 'SKILL.md'), 'utf8'), /Release skill instructions/);
    assert.equal(await readFile(join(registeredSkills[1], 'SKILL.md'), 'utf8'), editedSkill);
    assert.equal(await readFile(join(registeredSkills[1], 'LOCAL.md'), 'utf8'), 'User reference.');
    for (const directory of registeredSkills) {
      assert.equal(await readFile(join(directory, 'references/upgrade-example.md'), 'utf8'), '# New release reference\n');
    }
    const managedSkill = join(project, 'skills/zerone-library/SKILL.md');
    if (edition === '2.0') assert.match(await readFile(managedSkill, 'utf8'), /^name: zerone-library$/m);
    else await assert.rejects(readFile(managedSkill), { code: 'ENOENT' });
    assert.match(await readFile(join(project, 'package.json'), 'utf8'), new RegExp(commit));
    assert.match(run(['status']).stdout, /^Release: v9\.0\.0$/m);
    await assert.rejects(readFile(join(project, 'src/zerone/Modal.tsx')), { code: 'ENOENT' });
    const backups = join(project, '.zerone/backups');
    const upgrade = (await readdir(backups)).find(path => path.startsWith('upgrade-'));
    assert.equal(await readFile(join(backups, upgrade, 'package.json'), 'utf8'), manifest);
    assert.equal(await readFile(join(backups, upgrade, 'src/zerone/Button.css'), 'utf8'), before);
    assert.equal(await readFile(join(backups, upgrade, '.agents/skills/zerone-library/SKILL.md'), 'utf8'), originalSkill);
    const rerun = run(['upgrade']);
    assert.equal(rerun.status, 0, rerun.stderr);
    assert.match(rerun.stdout, /already points to v9\.0\.0[\s\S]*No files to update/);
    const strictUpgrade = run(['upgrade', '--strict', '--yes', '--json']);
    assert.equal(strictUpgrade.status, 1, strictUpgrade.stdout);
    assert.ok(JSON.parse(strictUpgrade.stdout).skipped.includes('src/zerone/Button.tsx'));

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
    assert.match(run(['status']).stdout, /^Release: unknown \(commit aaaaaaaa\)$/m);
    const onlineStatus = () => run(['status'], undefined, false, true).stdout;
    assert.match(onlineStatus(), /^Release: v9\.0\.0$/m);
    assert.deepEqual(JSON.parse(await readFile(manifestPath, 'utf8')), legacyInstall);
    const lock = join(project, 'package-lock.json');
    const differentCommit = 'b'.repeat(40);
    await writeFile(lock, (await readFile(lock, 'utf8')).replace(commit, differentCommit));
    assert.match(onlineStatus(), /^Release: unknown \(commit bbbbbbbb\)$/m);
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
    const tracked = 'public/assets/dropzone/pictures.svg';
    const edited = 'public/assets/playground/google.svg';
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
    assert.match(cancelled.stdout, /Remove public\/assets\/dropzone\/pictures\.svg/);
    assert.deepEqual(await readFile(join(project, tracked)), picture);
    await assert.rejects(readFile(join(project, 'public/assets/zerone/dropzone/pictures.svg')), { code: 'ENOENT' });

    const applied = run(command, 'y\n');
    assert.equal(applied.status, 0, applied.stderr);
    await assert.rejects(readFile(join(project, tracked)), { code: 'ENOENT' });
    assert.deepEqual(await readFile(join(project, 'public/assets/zerone/dropzone/pictures.svg')), picture);
    const [backup] = await readdir(join(project, '.zerone/backups'));
    assert.deepEqual(await readFile(join(project, '.zerone/backups', backup, tracked)), picture);
    assert.equal(await readFile(join(project, edited), 'utf8'), '<svg><!-- app edit --></svg>');
    assert.equal(await readFile(join(project, appAsset), 'utf8'), 'app image');
    assert.match(await readFile(join(project, component), 'utf8'), /\/assets\/zerone\/dropzone\/pictures\.svg/);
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
  const changedSelector = treeCss.replace(/\.zr-tree ul\b/, '.treeul');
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
    assert.deepEqual(await readFile(join(project, 'public/assets/zerone/dropzone/pictures.svg')), await readFile(from('public/assets/zerone/dropzone/pictures.svg')));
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
    const skill = new URL('../skills/zerone-library/', import.meta.url);
    for (const name of ['SKILL.md', ...(await readdir(new URL('references/', skill))).map((file) => `references/${file}`)]) {
      assert.deepEqual(await readFile(join(project, 'skills', 'zerone-library', name)), await readFile(new URL(name, skill)));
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
