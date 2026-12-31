#!/usr/bin/env node
import { checkWorkspace, detectManager, installManifest, lockfiles, resolvedCommit, runners } from './zerone-managers.mjs';
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, open, readFile, readdir, rename, rmdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, posix, relative } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { installationPaths, choosePaths, planMove, renamedFolders, remapPath, rewriteAssets, removeEmptyFolders } from './zerone-paths.mjs';
import { componentCatalog as catalogFor, componentFiles as filesFor } from './zerone-components.mjs';
import { matchingTokenGroups, parseTokenGroups, planTokenUpgrade, tokenClosure, tokenReferences, tokenSheet, unusedComponents, unusedTokens, withoutTokens, withTokens } from './zerone-prune.mjs';
import { checkBundledRenames, checkRenameCollisions, checkRenameSources, declaredTokens, parseRenamePairs, projectTokenFiles, renameTokens, validateRenameBatch } from './zerone-token-renames.mjs';
import { registryName, currentZeroneDependency, describeZeroneRelease, isPinnedZeroneRelease, lockedZeroneCommit, npmInstall, withLatestZeroneRelease } from './zerone-upgrade.mjs';
import packageMetadata from '../package.json' with { type: 'json' };
import skillBaseline from './zerone-skill-baseline.json' with { type: 'json' };

import { cachedLatest, clearReleaseCache, compareRelease, installedRelease, noticeLines, notificationEnabled } from './zerone-notify.mjs';
import { commands, options, help } from './zerone-commands.mjs';
import { customizeTheme } from './zerone-theme.mjs';
import { checkContrast } from './zerone-contrast.mjs';
import { recordBase, readBase, mergeTheme } from './zerone-merge.mjs';
import { versionSummary, discover, tokenInventory, skills, sourceInfo, diagnose } from './zerone-inspect.mjs';

import { auditUI, usageHint } from './zerone-ui.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));
const lucideVersion = packageMetadata.devDependencies['lucide-react'];
const usage = help();
let flags = {},
  result = {};
const messages = [];
function log(line) {
  if (!flags.json) return console.log(line);
  if (result.preview) messages.push(line);
}
// One process handles one command. Keep planned paths separate from applied work.
function mark(key, path) {
  const entries = result[key] ??= [];
  if (!entries.includes(path)) entries.push(path);
}
function recordChanges(changes) {
  for (const {path, incoming} of changes) mark(incoming == null ? 'removed' : 'updated', path);
}
function cancel(message) {
  result.cancelled = true;
  log(message);
}
function finishReport(failed = false) {
  const {updated=[], removed=[], skipped=[], conflicts=[], unchanged=[], cancelled, preview} = result;
  const partial = skipped.length || conflicts.length;
  const outcome = failed ? (conflicts.length ? 'conflict' : 'failed') : cancelled ? 'cancelled' : preview ? 'preview' : conflicts.length ? 'conflict'
    : skipped.length ? 'skipped' : updated.length || removed.length ? 'updated' : 'unchanged';
  result.summary = {outcome, complete: !failed && !cancelled && !partial && !preview,
    updated:updated.length, removed:removed.length, skipped:skipped.length,
    conflicts:conflicts.length, unchanged:unchanged.length};
  if (flags.strict && (partial || cancelled)) process.exitCode = 1;
  if (!preview && !failed) log('Summary: ' + outcome + ' | ' + updated.length + ' updated, ' + removed.length
    + ' removed, ' + skipped.length + ' skipped, ' + conflicts.length + ' conflicts, ' + unchanged.length + ' unchanged.');
}
function plan(changes, icons = false) {
  result.changes = changes.map(({ path, old, incoming }) => ({
    path,
    action: incoming == null ? 'remove' : old ? 'update' : 'add',
  }));
  result.dependencies = icons ? ['lucide-react@' + lucideVersion] : [];
  log('Preview only. No files changed.');
}
async function previewInstall(project, files, pending, kept = []) {
  for (const { path, old } of pending) log('  ' + (old ? 'Update ' : 'Add ') + path);
  for (const path of kept) log('  Keep ' + path + ' (existing file differs)');
  result.kept = kept;
  result.paths = paths;
  const installIcons = await iconDependencyNeeded(project, files);
  if (installIcons) log('  Install lucide-react@' + lucideVersion);
  plan(pending, installIcons);
}

// One CLI process handles one project. Resolve its layout once, before dispatch.
let paths, sourcePath, assetRoot, legacyDocumentPath, tokenPath;
function usePaths(layout) {
  paths = layout;
  sourcePath = paths.components;
  assetRoot = paths.assets;
  legacyDocumentPath = sourcePath + '/zerone-library.md';
  tokenPath = sourcePath + '/zerone-tokens.css';
}
usePaths(installationPaths());
const componentCatalog = files => catalogFor(files, sourcePath + '/');
const componentFiles = (files, catalog, names, excluded) =>
  filesFor(files, catalog, names, excluded, sourcePath + '/', assetRoot);
const publicAssets = 'public/assets/';
const assetMigration = 'Run zerone update --all for the installed edition to migrate its assets first.';
const statePath = '.zerone/install.json';
const skillPath = 'skills/zerone-library';
const registeredSkillPaths = ['.agents/skills/zerone-library', '.claude/skills/zerone-library'];
const skillPaths = [skillPath, ...registeredSkillPaths];
// Skill examples and reference styles must stay identical to the distributed bundle.
const isSkillFile = path => skillPaths.some(root => path.startsWith(`${root}/`));
const hash = (data) => createHash('sha256').update(data).digest('hex');
// Keep the shipped digest for safe three-way merges. The managed digest is
// diagnostic only. Never adopt an unrelated manual edit as a CLI customization.
function trackTheme(previous, next, old, incoming) {
  const before = old && hash(old);
  const after = incoming && hash(incoming);
  if (before && after && after !== next.files[tokenPath] &&
      (before === previous.files[tokenPath] || before === previous.managedThemeHash)) {
    next.managedThemeHash = after;
  } else {
    delete next.managedThemeHash;
  }
}
const portable = (path) => path.replaceAll('\\', '/');
// Match the documentation shipped by the original CLI, allowing CRLF checkouts.
const legacyDocumentHashes = {
  '2.0': '168c8ac465246c85be1da10f4952402cc16dbe40d40c6df1eb480d8e90f9b36b',
  '2.0-lite': 'e8b883ed2bb174d954125480640942b0ee20fc726e6394ee58a66ea0b9ec9d76',
};

async function listFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const location = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(location)).map((path) => join(entry.name, path)));
    } else if (entry.isFile()) {
      files.push(entry.name);
    }
  }
  return files;
}

async function existingFile(path) {
  try {
    return await lstat(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

async function skillFiles(distribution) {
  const root = join(distribution, skillPath);
  const files = await listFiles(root);
  if (!files.includes('SKILL.md') || !files.includes(join('references', 'setup-and-theming.md'))) {
    throw new Error('The bundled Zerone agent skill is incomplete.');
  }
  return files.map(name => [join(root, name), portable(name)]);
}

const skillHash = data => hash(data.toString('utf8').replaceAll('\r\n', '\n'));

// Only use known distribution hashes for untracked ZIP/manual installs.
// When a project has a record, its own hashes take precedence.
function matchesSkillBaseline(key, digest) {
  return digest === skillBaseline.files[key] || !!skillBaseline.legacy[key]?.includes(digest);
}

function skillRecordPath(root) {
  return root === registeredSkillPaths[1] ? '.zerone/skill-claude.json' : '.zerone/skill-agents.json';
}

async function skillBundle(distribution) {
  const files = await skillFiles(distribution);
  files.push([join(distribution, 'LICENSE'), 'LICENSE']);
  for (const edition of ['2.0', '2.0-lite']) {
    for (const name of ['zerone-tokens.css', 'zerone-typography.css']) {
      files.push([join(distribution, 'editions', edition, name), `assets/${edition}/${name}`]);
    }
  }
  return files;
}

let manager;
async function syncSkill(project, action, target) {
  const root = registeredSkillPaths[target === 'claude' ? 1 : 0];
  if (action === 'install') return writeSkill(project, root, repository);
  if (!await projectFile(await projectPath(project, `${root}/SKILL.md`))) {
    throw new Error(`No Skill at ${root}/. Run zerone skill install${target ? ' claude' : ''} first.`);
  }
  await withLatestZeroneRelease(release => writeSkill(project, root, release.directory, release.tag), await detectManager(project, false));
}

async function writeSkill(project, root, distribution, tag) {
  const record = skillRecordPath(root);
  const stored = await projectFile(await projectPath(project, record));
  const previous = stored ? JSON.parse(stored).files : null;
  const files = {};
  const changes = [];
  let skipped = 0;
  for (const [from, name] of await skillBundle(distribution)) {
    const key = portable(name);
    const path = `${root}/${key}`;
    const old = await projectFile(await projectPath(project, path));
    const incoming = await readFile(from);
    if (!incoming.length) throw new Error(`Empty Skill file: ${name}`);
    files[key] = skillHash(incoming);
    if (old && skillHash(old) === files[key]) {
      mark('unchanged',path);
      continue;
    }
    if (old && !tag) throw new Error(`Existing file differs: ${path}. Run skill update to preserve local edits.`);
    if (old && (previous ? skillHash(old) !== previous[key] : !matchesSkillBaseline(key, skillHash(old)))) {
      log(`  Skip ${path} (local edits or unknown Skill version)`);
      mark('skipped', path);
      // Keep the previous known hash rather than adopting a local edit as a new default.
      if (previous?.[key]) files[key] = previous[key];
      skipped++;
      continue;
    }
    if (tag) log(`  ${old ? 'Update' : 'Add'} ${path}`);
    changes.push({ path, old, incoming });
  }
  if (tag && !changes.length) {
    log(skipped ? 'No files to update. Local edits preserved.' : `Zerone Skill is up to date (${tag}).`);
    return;
  }
  if (tag && !await confirm(`Update ${root}/ to ${tag}?`)) {
    cancel('Skill update cancelled.');
    return;
  }
  if (changes.length || !stored) {
    await withProjectLock(project, () => applyFileChanges(project, stored, { files, version: tag?.replace(/^v/, '') ?? packageMetadata.version }, changes,
      tag ? 'skill-update-' : null, record));
  }
  recordChanges(changes);
  log(`Zerone Skill ${tag ? 'updated' : changes.length ? 'installed' : 'already installed'} at ${root}/.`);
}

async function editionFiles(edition, distribution = repository) {
  const editionRoot = join(distribution, 'editions', edition);
  const assetsRoot = join(editionRoot, 'public/assets/zerone');
  const source = (await readdir(editionRoot, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.(?:tsx|css)$/.test(entry.name))
    .map((entry) => entry.name);
  if (!source.includes('zerone-tokens.css') || !source.includes('Button.tsx')) {
    throw new Error(`The bundled Zerone ${edition} source is incomplete.`);
  }

  const skill = await skillFiles(distribution);

  return [
    ...[...source, 'LUCIDE-LICENSE'].map((name) => [join(editionRoot, name), join(sourcePath, name)]),
    ...['LICENSE', 'THIRD_PARTY_NOTICES.md'].map((name) => [join(distribution, name), join(sourcePath, name)]),
    ...(await listFiles(assetsRoot)).map((name) => [join(assetsRoot, name), join(assetRoot, name)]),
    ...skill.map(([from, name]) => [from, join(skillPath, name)]),
  ].map(([from, path]) => [from, portable(path)]);
}

async function iconDependencyNeeded(project, files) {
  const renderer = files.find(([, path]) => path === `${sourcePath}/LucideIconBase.tsx`);
  if (!renderer || !/from\s+['"]lucide-react['"]/.test(await readFile(renderer[0], 'utf8'))) return false;
  const manifest = JSON.parse(await readFile(await projectPath(project, 'package.json'), 'utf8'));
  return !manifest.dependencies?.['lucide-react'] && !manifest.devDependencies?.['lucide-react'];
}

async function packageTransaction(project, files, action) {
  await checkWorkspace(project);
  if (files.some(f => f.path === 'bun.lockb' && f.old))
    throw Error('Migrate bun.lockb to bun.lock before changing dependencies with Zerone.');
  try {
    return await action();
  } catch (error) {
    const failures = [];
    for (const { path, old } of files) {
      try {
        const target = await projectPath(project, path);
        const current = await projectFile(target);
        if (old && !current?.equals(old)) await replaceFile(target, old);
        if (!old && current) await unlink(target);
      } catch { failures.push(path); }
    }
    if (failures.length) throw Error(error.message + ' Check backups for ' + failures.join(', '));
    throw Error(error.message + ' Package files restored. Run ' + manager + ' install to refresh dependencies.');
  }
}

async function installDependency(project, name, spec, save) {
  const path = await projectPath(project, 'package.json');
  const text = await readFile(path, 'utf8');
  const manifest = JSON.parse(text);
  const key = save === '--save-dev' ? 'devDependencies' : 'dependencies';
  manifest[key] = { ...manifest[key], [name]: spec };
  const indent = text.match(/^([ \t]+)"/m)?.[1] ?? 2;
  await replaceFile(path, JSON.stringify(manifest, null, indent).replaceAll('\n', text.includes('\r\n') ? '\r\n' : '\n') + (text.match(/\r?\n$/)?.[0] ?? ''));
  await installManifest(project, manager);
}

async function ensureIconDependency(project, files, withinTransaction = false) {
  if (!await iconDependencyNeeded(project, files)) return;
  const path = await projectPath(project, 'package.json');
  const manifest = JSON.parse(await readFile(path, 'utf8'));
  if (manifest.dependencies?.react || manifest.devDependencies?.react) {
    log(`Installing lucide-react@${lucideVersion}…`);
    const install = () => manager === 'npm'
      ? npmInstall(project, 'lucide-react@' + lucideVersion, '--save-prod', true)
      : installDependency(project, 'lucide-react', lucideVersion, '--save-prod');
    if (withinTransaction) await install();
    else await packageTransaction(project, await projectPackageFiles(project), install);
  } else {
    // Source-only workspaces can install React and the recorded dependency together later.
    manifest.dependencies = { ...manifest.dependencies, 'lucide-react': lucideVersion };
    await replaceFile(path, `${JSON.stringify(manifest, null, 2)}\n`);
    log(`Recorded lucide-react@${lucideVersion} in package.json. Run ${manager} install when setting up React.`);
  }
}

function packageLock(files) {
  const lock = files.slice(1).find(f => f.old)?.old;
  if (!lock) return null;
  return manager === 'npm' ? JSON.parse(lock) : resolvedCommit(manager, lock);
}

async function projectPackageFiles(project) {
  return Promise.all(['package.json', ...lockfiles[manager]].map(async path => ({
    path, old: await projectFile(await projectPath(project, path)),
  })));
}

async function projectPath(project, path) {
  if (path.includes('\\') || path.includes(':') || path.split('/').some(part => !part || part === '..' || part === '.')) {
    throw new Error('Invalid project path: ' + path);
  }
  let current = project;
  for (const part of path.split('/')) {
    current = join(current, part);
    if ((await existingFile(current))?.isSymbolicLink()) throw new Error(`Symbolic link in ${path}.`);
  }
  return current;
}

async function projectFile(path) {
  const file = await existingFile(path);
  if (file && !file.isFile()) throw new Error(`Expected a regular file at ${path}.`);
  return file ? readFile(path) : null;
}

async function readLegacyDocument(path) {
  return (await existingFile(path))?.isFile() ? readFile(path) : null;
}

function isOriginalLegacyDocument(contents, edition) {
  return hash(contents.toString('utf8').replace(/\r\n/g, '\n')) === legacyDocumentHashes[edition];
}

function parseInstallState(stored) {
  const state = JSON.parse(stored);
  if (!Object.hasOwn(legacyDocumentHashes, state?.edition) || !state.files || typeof state.files !== 'object' ||
      Array.isArray(state.files) || (state.components !== undefined &&
      (!Array.isArray(state.components) || state.components.some((name) => typeof name !== 'string')))) {
    throw new Error(`Invalid ${statePath}.`);
  }
  if (state.paths !== undefined && !isDeepStrictEqual(state.paths, installationPaths(state.paths?.components))) {
    throw new Error('Invalid installation paths in ' + statePath);
  }
  if (state.tokenRenames !== undefined) {
    if (!Array.isArray(state.tokenRenames)) throw new Error(`Invalid token renames in ${statePath}.`);
    state.tokenRenames.forEach(validateRenameBatch);
  }
  for (const [key, pattern] of [['prunedTokens', /^--[a-z][\w-]*$/], ['skippedTokens', /^--[a-z][\w-]*$/], ['prunedComponents', /^[a-z][a-z0-9-]*$/], ['skippedComponents', /^[a-z][a-z0-9-]*$/]]) {
    const values = state[key];
    if (values !== undefined && (!Array.isArray(values) || values.some(value => typeof value !== 'string' || !pattern.test(value)))) {
      throw new Error(`Invalid ${key} in ${statePath}.`);
    }
  }
  if (state.components?.includes('tree-select-support-item')) {
    state.components = [...new Set(state.components.map(name => name === 'tree-select-support-item' ? 'tree-select' : name))];
  }
  return state;
}

async function readInstallState(project) {
  const stored = await projectFile(await projectPath(project, statePath));
  if (!stored) return null;
  const state = parseInstallState(stored);
  if (installationPaths(state.paths?.components).components !== sourcePath) throw new Error('Installation path changed. Retry the command.');
  return state;
}

function checkEdition(installed, requested) {
  if (installed && installed !== requested) throw new Error(`This app uses Zerone ${installed}. Choose the same edition.`);
}

async function installState(project, edition) {
  const stored = await readInstallState(project);
  checkEdition(stored?.edition, edition);
  return stored ?? { edition, files: {} };
}

async function checkEditionRenames(files, state) {
  if (!state.tokenRenames?.length) return;
  const [tokens] = files.find(([, path]) => path === tokenPath);
  checkBundledRenames(await readFile(tokens, 'utf8'), state.tokenRenames);
}

async function readEditionFile(from, path, state) {
  let data = await readFile(from);
  if (isSkillFile(path)) return data;
  if (path.startsWith(sourcePath + '/') && /\.(css|tsx)$/.test(path)) {
    data = rewriteAssets(data, installationPaths(), paths);
  }
  if (!state.tokenRenames?.length || !/\.(?:css|tsx|md)$/.test(path)) return data;
  return Buffer.from(renameTokens(data.toString('utf8'), state.tokenRenames));
}

async function snapshotTokens(files) {
  const [from] = files.find(([, path]) => path === tokenPath);
  return recordBase(await readFile(from));
}

async function bundledTokens(files, state) {
  const [from] = files.find(([, path]) => path === tokenPath);
  return tokenSheet((await readEditionFile(from, tokenPath, state)).toString('utf8'));
}

function componentPaths(path) {
  const styles = path.replace(/\.tsx$/, '.css');
  return [path, styles];
}

async function managedScope(files, state) {
  const catalog = componentCatalog(files);
  const pruned = new Set([...(state.prunedComponents ?? []), ...(state.skippedComponents ?? [])]);
  if (!pruned.size && !state.components) return { files, restored: [] };
  const roots = (state.components ?? [...catalog.keys()]).filter(name => !pruned.has(name));
  // Older Dropdown and Divider installs included the public name-based renderer.
  // Keep updating it if it is still tracked, since apps may have imported it directly.
  if (catalog.has('lucide-icon') && Object.hasOwn(state.files, `${sourcePath}/LucideIcon.tsx`) && !pruned.has('lucide-icon') && !roots.includes('lucide-icon')) {
    roots.push('lucide-icon');
  }
  const dependencies = await componentFiles(files, catalog, roots, pruned);
  const needed = new Set(dependencies.map(([, path]) => path));
  const restored = [...pruned].filter(name => needed.has(catalog.get(name)));
  if (state.components) return { files: dependencies, restored };
  const omitted = new Set([...pruned].filter(name => catalog.has(name)).flatMap(name => componentPaths(catalog.get(name))));
  return { files: files.filter(([, path]) => !omitted.has(path) || needed.has(path)), restored };
}

function rememberPrune(state, key, values) {
  if (values.length) state[key] = [...new Set(values)].sort();
  else delete state[key];
}

async function usageFiles(project, overlay = new Map(), reportLink) {
  const files = new Map();
  const relevant = path => path !== tokenPath && !isSkillFile(path) && !/\.md$/i.test(path);
  for await (const path of projectTokenFiles(project, readdir, '', reportLink && (path => {
    if (relevant(path)) reportLink(path);
  }))) {
    if (!relevant(path) || overlay.has(path)) continue;
    const contents = await projectFile(await projectPath(project, path));
    if (contents) files.set(path, contents.toString('utf8'));
  }
  for (const [path, data] of overlay) {
    if (data && relevant(path) && /\.(?:[jt]sx?|css|svg)$/.test(path)) files.set(path, data.toString('utf8'));
  }
  return files;
}

async function planPrunedTokens(project, files, state, changes, updateTokens) {
  const pruned = new Set([...(state.prunedTokens ?? []), ...(state.skippedTokens ?? [])]);
  const old = await projectFile(await projectPath(project, tokenPath));
  const bundled = await bundledTokens(files, state);
  if (!pruned.size) return { old, incoming: Buffer.from(bundled.css), restored: [] };
  const local = old ? tokenSheet(old.toString('utf8')) : null;
  const future = updateTokens || !local ? bundled : local;
  const known = new Set([...bundled.byName.keys(), ...(local?.byName.keys() ?? [])]);
  const sources = await usageFiles(project, new Map(changes.map(({ path, incoming }) => [path, incoming])));
  const { roots, review } = tokenReferences(sources, known);
  for (const name of future.byName.keys()) if (!pruned.has(name)) {
    if (!roots.has(name)) roots.set(name, tokenPath);
  }
  const needed = tokenClosure([future, bundled], [...roots, ...review]);
  const restored = [...pruned].filter(name => needed.has(name) && bundled.byName.has(name));
  for (const name of restored) {
    log(`  Restore ${name} (required by ${needed.get(name)})`);
    pruned.delete(name);
  }
  const css = future === bundled ? withoutTokens(bundled, pruned) : withTokens(local, bundled, new Set(restored));
  return { old, incoming: Buffer.from(css), restored };
}

async function legacyEdition(project) {
  const tokens = await projectFile(await projectPath(project, `${sourcePath}/zerone-tokens.css`));
  if (!tokens) return null;
  return /^\s*--component-[\w-]+\s*:/m.test(tokens.toString()) ? '2.0' : '2.0-lite';
}

async function replaceFile(path, data) {
  await mkdir(dirname(path), { recursive: true });
  const staging = await mkdtemp(join(dirname(path), '.zerone-'));
  const temporary = join(staging, 'file');
  try {
    await writeFile(temporary, data);
    await rename(temporary, path);
  } finally {
    if (await existingFile(temporary)) await unlink(temporary);
    await rmdir(staging);
  }
}

async function withProjectLock(project, run) {
  if (flags['dry-run']) return run();
  const directory = await projectPath(project, '.zerone');
  await mkdir(directory, { recursive: true });
  const path = join(directory, 'write.lock');
  const lock = await open(path, 'wx');
  try {
    await run();
  } finally {
    await lock.close();
    await unlink(path);
  }
}

function inspectPaths(project) {
  return {
    hash,
    read: async path => projectFile(await projectPath(project, path)),
    folder: async path => {
      const dir = await projectPath(project, path);
      const info = await existingFile(dir);
      if (info && !info.isDirectory()) throw new Error('Expected a directory at ' + path);
      return info ? dir : null;
    },
  };
}

async function moveInstallation(project, destination, dryRun) {
  const manifest = await projectFile(await projectPath(project, statePath));
  if (!manifest) throw new Error('Install Zerone with init or add before moving it.');
  const state = parseInstallState(manifest);
  const resolve = path => projectPath(project, path);
  const inspect = inspectPaths(project);
  const plan = () => planMove(project, state, paths, destination, inspect);
  const preview = await plan();
  const { changes, deletes, next, renamed } = preview;
  Object.assign(result,{from:paths,to:destination,renamed,files:changes.map(c=>c.path)});
  if (renamed) log('Detected a manually renamed Zerone installation. Keep local edits and sync references.');
  log('Components: ' + sourcePath + ' -> ' + destination.components);
  log('Assets: ' + assetRoot + ' -> ' + destination.assets);
  log('Move ' + deletes.length + ' tracked files. Other files stay in place.');
  for (const change of changes) {
    if (change.old && change.incoming) log('  Update ' + change.path);
  }
  log('Review custom aliases and computed imports or URLs after moving.');
  if (dryRun) return log('Preview only. No files changed.');
  if (!await confirm(renamed ? 'Sync renamed installation?' : 'Move Zerone?')) return log('Move cancelled.');
  await withProjectLock(project, async () => {
    const current = await plan();
    if (!isDeepStrictEqual(current, preview)) {
      throw new Error('Project changed after preview. Run move again.');
    }
    await applyFileChanges(project, manifest, next, changes, 'move-');
    await removeEmptyFolders(deletes, paths, resolve);
  });
  log((renamed ? 'Synced Zerone at ' : 'Moved Zerone to ') + destination.components + '.');
}

async function install(project, edition, files) {
  const state = await installState(project, edition);
  if (state.prunedTokens?.length || state.prunedComponents?.length || state.skippedTokens?.length || state.skippedComponents?.length) {
    throw new Error('This installation has saved prune choices. Use zerone update --all to update it or zerone add to restore components.');
  }
  await checkEditionRenames(files, state);
  if (Object.keys(state.files).length && state.assetRoot !== assetRoot) throw new Error(assetMigration);

  // Check conflicts before copying any files. Identical files allow safe reruns.
  const pending = [];
  const conflicts = [];
  for (const [from, relativePath] of files) {
    const to = await projectPath(project, relativePath);
    const existing = await existingFile(to);
    const incoming = await readEditionFile(from, relativePath, state);
    if (!existing) {
      pending.push([incoming, to]);
    } else if (!existing.isFile() || !(await readFile(to)).equals(incoming)) {
      conflicts.push(relativePath);
    }
    state.files[relativePath] = hash(incoming);
  }
  if (conflicts.length) {
    throw new Error(`Existing files differ. Move or merge them before retrying:\n${conflicts.map((path) => `  ${path}`).join('\n')}`);
  }

  if (flags['dry-run']) {
    const additions = pending.map(([incoming, to]) => ({ incoming, path: portable(relative(project, to)) }));
    return previewInstall(project, files, additions);
  }
  await ensureIconDependency(project, files);
  await ensureBackupIgnore(project);
  state.sourceVersion = packageMetadata.version;
  state.tokenBaseline = await snapshotTokens(files);

  for (const [incoming, to] of pending) {
    await mkdir(dirname(to), { recursive: true });
    await writeFile(to, incoming, { flag: 'wx' });
  }

  delete state.components;
  state.assetRoot = assetRoot;
  state.paths = paths;
  await replaceFile(await projectPath(project, statePath), `${JSON.stringify(state, null, 2)}\n`);

  const legacyPath = await projectPath(project, legacyDocumentPath);
  const legacy = await readLegacyDocument(legacyPath);
  if (legacy) {
    if (isOriginalLegacyDocument(legacy, edition)) {
      await unlink(legacyPath);
      log(`Replaced ${legacyDocumentPath} with ${skillPath}/.`);
    } else {
      log(`Kept the existing ${legacyDocumentPath} because its content differs from the original CLI copy.`);
    }
  }

  log(`Zerone ${edition}: ${pending.length} files copied, ${files.length - pending.length} already present.`);
  log(`Import ${tokenPath} followed by ${sourcePath}/zerone-typography.css once at your app entry point.`);
  log(`Agent documentation is available at ${skillPath}/SKILL.md.`);
}

async function add(project, requestedEdition, components) {
  await withProjectLock(project, async () => {
    const stored = await readInstallState(project);
    const previousEdition = stored?.edition ?? await legacyEdition(project);
    const edition = requestedEdition ?? previousEdition;
    if (!edition) throw new Error('Choose --edition 2.0 or --edition 2.0-lite for the first installation.');
    checkEdition(previousEdition, edition);
    if (previousEdition && stored?.assetRoot !== assetRoot) throw new Error(assetMigration);

    const files = await editionFiles(edition);
    const catalog = componentCatalog(files);
    for (const name of components) if (catalog.has(name)) log(name + ': ' + usageHint(name));
    const state = stored ?? { edition, files: {} };
    await checkEditionRenames(files, state);
    state.assetRoot = assetRoot;
    state.paths = paths;
    // An older project with copied components keeps its existing whole-edition update behavior.
    if (state.components || !previousEdition) {
      state.components = [...new Set([...(state.components ?? []), ...components])].sort();
    }
    const requested = await componentFiles(files, catalog, components);
    const requestedPaths = new Set(requested.map(([, path]) => path));
    const restored = [...(state.prunedComponents ?? []), ...(state.skippedComponents ?? [])].filter(name => requestedPaths.has(catalog.get(name)));
    for (const key of ['prunedComponents', 'skippedComponents']) {
      rememberPrune(state, key, (state[key] ?? []).filter(name => !restored.includes(name)));
    }
    const selected = state.components ? (await managedScope(files, state)).files : requested;
    const pending = [];
    const kept = [];
    for (const [from, path] of selected) {
      if (path === tokenPath && (state.prunedTokens?.length || state.skippedTokens?.length)) continue;
      const existing = await projectFile(await projectPath(project, path));
      const incoming = await readEditionFile(from, path, state);
      if (existing && !existing.equals(incoming)) kept.push(path);
      if (!existing) pending.push({ path, old: null, incoming });
      // Keep recorded local edits. For an existing untracked file, use the shipped hash as a conservative baseline.
      if (!existing || !Object.hasOwn(state.files, path)) state.files[path] = hash(incoming);
    }
    if (state.prunedTokens?.length || state.skippedTokens?.length) {
      const { old, incoming, restored: tokens } = await planPrunedTokens(project, files, state, pending, false);
      if (!old?.equals(incoming)) {
        pending.push({ path: tokenPath, old, incoming });
        if (!old || state.files[tokenPath] === hash(old)) state.files[tokenPath] = hash(incoming);
      }
      for (const key of ['prunedTokens', 'skippedTokens']) rememberPrune(state, key, (state[key] ?? []).filter(name => !tokens.includes(name)));
    }
    if (flags['dry-run']) return previewInstall(project, selected, pending, kept);
    await ensureIconDependency(project, selected);
    await ensureBackupIgnore(project);
    if (!previousEdition) state.sourceVersion = packageMetadata.version;
    if (!previousEdition || pending.some(f=>f.path===tokenPath)) state.tokenBaseline = await snapshotTokens(files);
    if (restored.length || stored?.prunedTokens?.length || stored?.skippedTokens?.length) {
      const old = await projectFile(await projectPath(project, statePath));
      await applyFileChanges(project, old, state, pending, 'add-');
    } else {
      // Record the intended selection before copying so a retry can finish a partial install.
      await replaceFile(await projectPath(project, statePath), `${JSON.stringify(state, null, 2)}\n`);
      for (const { path, incoming } of pending) {
        const to = await projectPath(project, path);
        await mkdir(dirname(to), { recursive: true });
        await writeFile(to, incoming, { flag: 'wx' });
      }
    }
    for (const path of kept) log(`  Keep ${path} (existing file differs)`);
    log(`Zerone ${edition}: ${components.join(', ')}. ${pending.length} files added.`);
    log(`Import ${tokenPath} followed by ${sourcePath}/zerone-typography.css once at your app entry point.`);
  });
}

// Static pairs are separate from confirmed defects in the app's rendered UI.
function reportContrast(sheet, renames) {
  const pairs = checkContrast(sheet, renames);
  const review = pairs.filter(pair => pair.status === 'review');
  const unknown = pairs.filter(pair => pair.status === 'unverified');
  result.contrast = { pairs, review: review.length, unverified: unknown.length };
  log('Token contrast: ' + review.length + ' to review, ' + unknown.length + ' unresolved. Check actual UI surfaces.');
  for (const pair of review) {
    log('  ' + pair.mode + ' ' + pair.role + ' (' + pair.foreground + ' on ' + pair.background +
      '): ' + pair.ratio.toFixed(2) + ':1, target ' + pair.minimum + ':1.');
  }
}

async function notifyRelease(project, status = false, inputs) {
  if (!notificationEnabled()) return;
  try {
    if (!inputs) {
      manager ??= await detectManager(project, false);
      const files = await projectPackageFiles(project);
      inputs = [JSON.parse(files[0].old), packageLock(files)];
    }
    const current = installedRelease(...inputs);
    if (!current) return;
    const check = compareRelease(current, await cachedLatest());
    if (status) result.releaseCheck = check;
    for (const line of noticeLines(check, runners[manager], status)) log(line);
  } catch { /* A notification must never change a command's outcome. */ }
}

async function status(project, doctor = false) {
  const state = await readInstallState(project);
  const edition = state?.edition ?? (await legacyEdition(project));
  if (!edition) {
    result.installed = false;
    if (doctor) throw Error('No Zerone installation found.');
    log('No Zerone installation found.');
    return;
  }
  const inspect = inspectPaths(project);
  if (state && !(await inspect.folder(sourcePath))) {
    log('Edition: ' + edition + '\nMissing installation directory: ' + sourcePath);
    const found = await renamedFolders(project, state, paths, inspect);
    Object.assign(result, { installed: false, missingDirectory: sourcePath, candidates: found });
    if (doctor) throw Error('Missing installation directory ' + sourcePath);
    if (!found.length)
      return log('No verified folder found under src/. Check the path and restore missing files before continuing.');
    log(
      found.length > 1
        ? 'Multiple matches. Verify which folder to use before syncing.'
        : 'Possible manual rename. Preview the sync:',
    );
    for (const folder of found) log('  ' + runners[manager] + ' zerone move ' + folder + ' --dry-run');
    return;
  }
  const manifest = JSON.parse(await readFile(await projectPath(project, 'package.json'), 'utf8'));
  const lock = packageLock(await projectPackageFiles(project));
  const release = await describeZeroneRelease(manifest, lock, state?.release, notificationEnabled());
  const files = await editionFiles(edition);
  const installed = new Set();
  const modified = [];
  const missing = [];
  for (const [, path] of files) {
    const tracked = Boolean(state && Object.hasOwn(state.files, path));
    if (!tracked && !path.endsWith('.tsx')) continue;
    const existing = await projectFile(await projectPath(project, path));
    if (existing) installed.add(path);
    if (tracked && !existing) missing.push(path);
    if (tracked && existing && hash(existing) !== state.files[path]) {
      if (path === tokenPath && hash(existing) === state.managedThemeHash) {
        result.managedTheme = path;
        log('CLI-managed theme: ' + path);
      } else modified.push(path);
    }
  }
  const installedComponents = [...componentCatalog(files)]
    .filter(([, path]) => installed.has(path))
    .map(([name]) => name);
  log(`Edition: ${edition}`);
  log('Package manager: ' + manager);
  const source = sourceInfo(manifest, repository, release);
  const versions = await skills(project, await skillBundle(repository), state);
  Object.assign(result, {
    installed: true,
    packageManager: manager,
    tracked: !!state,
    source,
    paths,
    skills: versions,
    installedComponents,
    modifiedFiles: modified,
    missingFiles: missing,
    selectedComponents: state?.components,
    prunedComponents: state?.prunedComponents,
    prunedTokens: state?.prunedTokens?.length,
  });
  if (source.type === 'local') {
    log('Source: Local (' + source.path + ')');
    if (source.commit) log('Commit: ' + source.commit.slice(0, 10) + ' · ' + (source.modified ? 'Modified' : 'Clean'));
  } else log('Release: ' + release);
  if (!doctor) await notifyRelease(project, true, [manifest, lock, release]);
  result.versions = versionSummary(state, versions, manager);
  for (const line of result.versions.messages) log(line);
  if (doctor) {
    const sources = await usageFiles(project);
    const findings = await diagnose(project, result, sources, manifest);
    if (flags.ui) {
      const css = await projectFile(await projectPath(project, tokenPath));
      if (css) reportContrast(tokenSheet(css.toString('utf8')), state?.tokenRenames);
      const ui = await auditUI(sources, sourcePath, css?.toString('utf8') ?? '', state?.tokenRenames);
      result.ui = { scanned: ui.scanned, skipped: ui.skipped };
      findings.push(...ui.findings);
      result.suggestions = findings.filter(f => f.severity === 'suggestion').length;
      log('UI audit: ' + ui.scanned + ' files inspected, ' + ui.skipped + ' skipped. Check rendered layout in a browser.');
    }
    const errors = findings.filter(f => f.severity === 'error').length;
    Object.assign(result, { findings, errors, warnings: findings.length - errors - (result.suggestions ?? 0) });
    for (const f of findings) log(f.severity.toUpperCase() + ' [' + f.code + '] ' + f.message);
    log(errors + ' errors, ' + result.warnings + ' warnings' + (flags.ui ? ', ' + result.suggestions + ' suggestions' : ''));
    if (errors) process.exitCode = 1;
    return;
  }
  log(`Components: ${sourcePath}/\nAssets: ${assetRoot}/`);
  log(`Installation: ${state?.components ? 'selected components' : state ? 'whole edition' : 'legacy (untracked)'}`);
  log(`Installed components: ${installedComponents.join(', ') || 'none'}`);
  if (state?.components)
    log(
      `Selected components: ${state.components.filter(name => !state.prunedComponents?.includes(name)).join(', ') || 'none'}`,
    );
  if (state?.prunedComponents?.length) log(`Pruned components: ${state.prunedComponents.join(', ')}`);
  if (state?.prunedTokens?.length) log(`Pruned tokens: ${state.prunedTokens.length}`);
  if (state?.skippedComponents?.length) log(`Skipped new components: ${state.skippedComponents.join(', ')}`);
  if (state?.skippedTokens?.length) log(`Skipped new tokens: ${state.skippedTokens.length}`);
  log(
    state
      ? `Locally modified files: ${modified.join(', ') || 'none'}`
      : 'Locally modified files: unknown without an installation record',
  );
  if (missing.length) log(`Missing tracked files: ${missing.join(', ')}`);
}

async function confirm(message) {
  if (flags.yes) return true;
  const prompt = createInterface({ input: process.stdin });
  try {
    process.stdout.write(`${message} [y/N] `);
    for await (const answer of prompt) return /^y(es)?$/i.test(answer.trim());
    return false;
  } finally {
    prompt.close();
  }
}

async function backupFiles(project, prefix, files) {
  const backups = await projectPath(project, '.zerone/backups');
  await mkdir(backups, { recursive: true });
  await ensureBackupIgnore(project);
  const backup = await mkdtemp(join(backups, prefix));
  for (const { path, old } of files) {
    const file = join(backup, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, old, { flag: 'wx' });
  }
  log(`Backup saved to ${portable(relative(project, backup))}/`);
}

async function ensureBackupIgnore(project) {
  const ignore = await projectPath(project, '.zerone/.gitignore');
  if (!await existingFile(ignore)) await writeFile(ignore, '/backups/\n', {flag:'wx'});
}

// Caller holds the project lock. Restore previously written files if a later write fails.
async function applyFileChanges(project, manifest, next, changes, prefix, recordPath = statePath) {
  if (recordPath === statePath && manifest && !Buffer.isBuffer(next) && !['prune-undo-', 'move-'].includes(prefix)) {
    const change = changes.find(({ path }) => path === tokenPath);
    if (change) trackTheme(JSON.parse(manifest), next, change.old, change.incoming);
  }
  const manifestPath = await projectPath(project, recordPath);
  const assertCurrent = async ({ path, old }) => {
    const file = await projectFile(await projectPath(project, path));
    if (old ? !file?.equals(old) : file) throw new Error(`${path} changed after the preview. Run the command again.`);
  };
  await assertCurrent({ path: recordPath, old: manifest });
  for (const change of changes) await assertCurrent(change);
  if (prefix) await backupFiles(project, prefix, [{ path: recordPath, old: manifest }, ...changes].filter(({ old }) => old));
  const applied = [];
  try {
    for (const change of changes) {
      await assertCurrent(change);
      const to = await projectPath(project, change.path);
      if (!change.incoming) await unlink(to);
      else if (change.old) await replaceFile(to, change.incoming);
      else {
        await mkdir(dirname(to), { recursive: true });
        await writeFile(to, change.incoming, { flag: 'wx' });
      }
      applied.push(change);
    }
    await assertCurrent({ path: recordPath, old: manifest });
    await replaceFile(manifestPath, Buffer.isBuffer(next) ? next : `${JSON.stringify(next, null, 2)}\n`);
  } catch (error) {
    const failed = [];
    for (const { path, old, incoming } of applied.reverse()) {
      try {
        const to = await projectPath(project, path);
        const file = await projectFile(to);
        if (incoming ? !file?.equals(incoming) : file) throw new Error('File changed during rollback.');
        if (old) await replaceFile(to, old);
        else await unlink(to);
      } catch {
        failed.push(path);
      }
    }
    if (failed.length) throw new Error(`${error.message}\nCheck these paths against the backup:\n${failed.join('\n')}`);
    throw error;
  }
}

function preparePrune(state, installed, bundled, sources, files) {
  const candidates = new Map();
  for (const [name, path] of componentCatalog(files)) {
    const paths = componentPaths(path).filter(file => sources.has(file));
    // Keep untracked or locally edited modules and their dependencies.
    if (!paths.includes(path) || paths.some(file => hash(sources.get(file)) !== state.files[file])) continue;
    const exported = path.slice(sourcePath.length + 1, -4);
    const css = sources.get(componentPaths(path)[1]) ?? '';
    const classes = [...css.matchAll(/(?<![\w.-])\.([a-z][\w-]*)/gi)].map(match => match[1]);
    candidates.set(name, { name, paths, classes, modules: [name, exported.toLowerCase(), ...paths.map(file => file.split('/').at(-1).toLowerCase())] });
  }
  const components = unusedComponents(candidates, sources, sourcePath);
  const removedPaths = new Set(components.removable.flatMap(entry => entry.paths));
  const tokens = unusedTokens(installed, bundled, [...sources].filter(([path]) => !removedPaths.has(path)));
  return { components, tokens };
}

async function pruneProject(project, apply) {
  const manifest = await projectFile(await projectPath(project, statePath));
  if (!manifest) throw new Error('Install Zerone with zerone init or zerone add before pruning.');
  const state = parseInstallState(manifest);
  const old = await projectFile(await projectPath(project, tokenPath));
  if (!old) throw new Error(`Restore ${tokenPath} before pruning.`);
  const local = tokenSheet(old.toString('utf8'));
  const files = await editionFiles(state.edition);
  const bundled = await bundledTokens(files, state);
  const linked = [];
  const sources = await usageFiles(project, new Map(), path => linked.push(path));
  if (linked.length) {
    log(`Review linked project paths before pruning. Their references could not be checked: ${linked.join(', ')}`);
    return;
  }
  const { components, tokens } = preparePrune(state, local, bundled, sources, files);
  const removeNames=components.removable.map(c=>c.name);
  result.summary={components:removeNames.length,tokens:tokens.removable.size};
  result.components=removeNames;
  if (flags.verbose) {
    result.tokens = [...tokens.removable];
    for (const name of removeNames) log('  Remove component ' + name);
    for (const name of tokens.removable) log('  Remove token ' + name);
  } else if (removeNames.length || tokens.removable.size) log('Use --verbose for individual names.');
  if (components.review.size) log(`  Review dynamic component references in ${[...components.review].join(', ')}. Potential dependencies were kept.`);
  if (tokens.review.size) {
    const locations = [...new Set(tokens.review.values())].join(', ');
    log(`  Review dynamic token references in ${locations}. ${tokens.review.size} possible tokens were kept.`);
  }
  const count = `${components.removable.length} component(s) and ${tokens.removable.size} token(s)`;
  log(`Zerone ${state.edition}: ${count} eligible for removal.`);
  if (!apply) {
    log('Preview only. Use --apply to confirm and back up eligible files.');
    return;
  }
  if (!components.removable.length && !tokens.removable.size) return;
  if (!await confirm(`Prune ${count}?`)) {
    log('Prune cancelled.');
    return;
  }
  await withProjectLock(project, async () => {
    const current = await usageFiles(project, new Map(), path => linked.push(path));
    if (linked.length || current.size !== sources.size || [...sources].some(([path, text]) => current.get(path) !== text)) {
      throw new Error('Project references changed after the preview. Run prune again.');
    }
    const next = { ...state, files: { ...state.files } };
    rememberPrune(next, 'prunedComponents', [...(state.prunedComponents ?? []), ...components.removable.map(({ name }) => name)]);
    rememberPrune(next, 'prunedTokens', [...(state.prunedTokens ?? []), ...tokens.removable]);
    const changes = components.removable.flatMap(({ paths }) => paths.map(path => {
      delete next.files[path];
      return { path, old: Buffer.from(sources.get(path)), incoming: null };
    }));
    if (tokens.removable.size) {
      const incoming = Buffer.from(withoutTokens(local, tokens.removable));
      if (state.files[tokenPath] === hash(old)) next.files[tokenPath] = hash(incoming);
      changes.push({ path: tokenPath, old, incoming });
    }
    await applyFileChanges(project, manifest, next, changes, 'prune-');
    log(`Pruned ${count}.`);
  });
}

async function undoPrune(project, dryRun) {
  const manifest = await projectFile(await projectPath(project, statePath));
  if (!manifest) throw new Error('No Zerone installation record found.');
  const state = parseInstallState(manifest);
  const backups = '.zerone/backups';
  const directory = await projectPath(project, backups);
  const entries = await existingFile(directory) ? await readdir(directory, { withFileTypes: true }) : [];
  const snapshots = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !/^prune-[a-z0-9]{6}$/i.test(entry.name)) continue;
    const path = `${backups}/${entry.name}`;
    if (await existingFile(await projectPath(project, `${path}/undone`))) continue;
    const savedPath = await projectPath(project, `${path}/${statePath}`);
    const info = await existingFile(savedPath);
    if (info?.isFile()) snapshots.push({ path, savedPath, time: info.mtimeMs });
  }
  snapshots.sort((a, b) => b.time - a.time);
  let selected;
  for (const snapshot of snapshots) {
    const saved = await readFile(snapshot.savedPath);
    if (JSON.stringify(parseInstallState(saved)) !== JSON.stringify(state)) {
      selected = { ...snapshot, saved };
      break;
    }
  }
  if (!selected) {
    log('No applied prune to undo.');
    return;
  }

  const previous = parseInstallState(selected.saved);
  const conflict = detail => new Error(`${detail} Review the files in ${selected.path}/ to restore them manually.`);
  if (previous.edition !== state.edition) throw conflict('The edition changed after pruning.');
  const catalog = componentCatalog(await editionFiles(previous.edition));
  const owners = new Map([...catalog].flatMap(([name, path]) => componentPaths(path).map(file => [file, name])));
  // Keep original backups immutable. Rebase their paths and known hashes for a later move.
  const priorPaths = installationPaths(previous.paths?.components);
  const relocated = priorPaths.components !== sourcePath;
  if (relocated) {
    const recorded = {};
    for (const [key, digest] of Object.entries(previous.files)) {
      const target = remapPath(key, priorPaths, paths);
      recorded[target] = digest;
      if (target === key || !/\.(?:tsx|css)$/.test(key)) continue;
      const contents = await projectFile(await projectPath(project, target));
      if (contents && hash(rewriteAssets(contents, paths, priorPaths)) === digest) recorded[target] = hash(contents);
    }
    previous.files = recorded;
    previous.paths = paths;
    previous.assetRoot = assetRoot;
  }
  const expected = { ...previous, files: { ...previous.files } };
  const changes = [];
  const components = new Set();
  const restoredTokens = new Set((state.prunedTokens ?? []).filter(name => !previous.prunedTokens?.includes(name)));
  const snapshotFiles = (await listFiles(await projectPath(project, selected.path))).map(portable);
  for (const savedPath of snapshotFiles) {
    if (savedPath === statePath) continue;
    const path = remapPath(savedPath, priorPaths, paths);
    const savedData = await projectFile(await projectPath(project, selected.path + '/' + savedPath));
    const incoming = rewriteAssets(savedData, priorPaths, paths);
    if (relocated && previous.files[path] === hash(savedData)) previous.files[path] = hash(incoming);
    const old = await projectFile(await projectPath(project, path));
    if (path === tokenPath) {
      const original = tokenSheet(incoming.toString('utf8'));
      if (!restoredTokens.size || [...restoredTokens].some(name => !original.byName.has(name))) {
        throw conflict('The recorded token removals changed after pruning.');
      }
      const pruned = withoutTokens(original, restoredTokens);
      if (!old?.equals(Buffer.from(pruned))) throw conflict(`${tokenPath} changed after pruning.`);
      if (previous.files[path] === hash(incoming)) expected.files[path] = hash(pruned);
    } else {
      const name = owners.get(path);
      if (!name || previous.files[path] !== hash(incoming)) throw conflict(`Unexpected backup file ${path}.`);
      if (old) throw conflict(`${path} already exists.`);
      if (catalog.get(name) === path) components.add(name);
      delete expected.files[path];
    }
    changes.push({ path, old, incoming });
  }
  if (restoredTokens.size && !snapshotFiles.includes(priorPaths.components + '/zerone-tokens.css')) throw conflict('The token backup is missing.');
  rememberPrune(expected, 'prunedComponents', [...(previous.prunedComponents ?? []), ...components]);
  rememberPrune(expected, 'prunedTokens', [...(previous.prunedTokens ?? []), ...restoredTokens]);
  if (!changes.length || !isDeepStrictEqual(expected, state)) {
    throw conflict('The installation record changed after pruning.');
  }
  result.files = changes.map(c => c.path);
  log(`Restore the prune backup from ${selected.path}/:`);
  for (const { path } of changes) log(`  Restore ${path}`);
  log(`  Restore ${statePath}`);
  if (dryRun) {
    log('Preview only. No files changed.');
    return;
  }
  if (!await confirm('Undo the last prune?')) {
    log('Prune undo cancelled.');
    return;
  }
  const marker = { path: `${selected.path}/undone`, old: null, incoming: Buffer.from('Restored\n') };
  await withProjectLock(project, () => applyFileChanges(project, manifest, relocated ? previous : selected.saved, [...changes, marker], 'prune-undo-'));
  log(`Prune undone. Restored ${changes.length} file(s) and the previous installation record.`);
}

async function setProjectTheme(project, manifest, state) {
  if (!state) throw Error('Install Zerone with init or add before changing the theme.');
  const old = await projectFile(await projectPath(project, tokenPath));
  if (!old) throw Error('Restore ' + tokenPath + ' before changing the theme.');
  const css = old.toString('utf8');
  const updated = customizeTheme(css, {color: flags.color, palette: flags.palette, font: flags.font, renames:state.tokenRenames});
  const previous = tokenSheet(css);
  const values = tokenSheet(updated);
  result.tokens = values.declarations.flatMap(({name,value,block}) => {
    const before = previous.byName.get(name)?.find(entry => entry.block.key === block.key)?.value ?? null;
    return before === value ? [] : [{name,before,after:value}];
  });
  for (const {name,before,after} of result.tokens) log('  ' + name + ': ' + (before ?? '(new)') + ' -> ' + after);
  // Report contrast without changing the design's Alias or Component bindings.
  if (flags.color && (!flags.palette || flags.palette === 'primary')) reportContrast(values, state.tokenRenames);
  if (flags.font) log('Load the requested font in the app. No fonts are downloaded.');
  const changes = css === updated ? [] : [{path: tokenPath, old, incoming:Buffer.from(updated)}];
  if (flags['dry-run']) return plan(changes);
  if (!changes.length) return log('Theme is already up to date.');
  if (!await confirm('Apply these theme changes?')) return cancel('Theme change cancelled.');
  await withProjectLock(project, () => applyFileChanges(project,manifest,state,changes,'theme-'));
  recordChanges(changes);
  log('Updated ' + tokenPath + '.');
}

async function addProjectTokenGroups(project, targets, dryRun) {
  const manifest = await projectFile(await projectPath(project, statePath));
  if (!manifest) throw new Error('Install Zerone with zerone init or zerone add before adding tokens.');
  const state = parseInstallState(manifest);
  const old = await projectFile(await projectPath(project, tokenPath));
  if (!old) throw new Error(`Restore ${tokenPath} before adding tokens.`);
  const local = tokenSheet(old.toString('utf8'));
  const bundled = await bundledTokens(await editionFiles(state.edition), state);
  const selected = matchingTokenGroups(bundled, targets, state.tokenRenames);
  const needed = tokenClosure([local, bundled], [...selected].map(name => [name, 'requested']));
  result.groups = targets;
  result.tokens = [];
  const incoming = Buffer.from(withTokens(local, bundled, new Set(needed.keys())));
  const next = { ...state, files: { ...state.files } };
  rememberPrune(next, 'prunedTokens', (state.prunedTokens ?? []).filter(name => !needed.has(name)));
  rememberPrune(next, 'skippedTokens', (state.skippedTokens ?? []).filter(name => !needed.has(name)));
  if (old.equals(incoming) && JSON.stringify(next) === JSON.stringify(state)) {
    log('Requested tokens and their dependencies are already present.');
    return;
  }
  for (const [name, reason] of needed) {
    const modes = new Set((local.byName.get(name) ?? []).map(({ block }) => block.key));
    if (bundled.byName.get(name)?.some(({ block }) => !modes.has(block.key))) {
      result.tokens.push(name);
      log(`  Add ${name} (${reason === 'requested' ? reason : `required by ${reason}`})`);
    }
  }
  if (dryRun) {
    log('Preview only. No files changed.');
    return;
  }
  if (!await confirm('Restore these token groups?')) {
    log('Token group add cancelled.');
    return;
  }
  if (state.files[tokenPath] === hash(old)) next.files[tokenPath] = hash(incoming);
  await withProjectLock(project, () => applyFileChanges(project, manifest, next,
    [{ path: tokenPath, old, incoming }], 'token-group-add-'));
  log(`Updated ${tokenPath}. Existing token values were preserved.`);
}

async function renameProjectTokens(project, batch, apply) {
  const manifestPath = await projectPath(project, statePath);
  const manifest = await projectFile(manifestPath);
  if (!manifest) throw new Error('Install Zerone with zerone init or zerone add before renaming tokens.');
  const state = parseInstallState(manifest);
  const tokens = await projectFile(await projectPath(project, tokenPath));
  if (!tokens) throw new Error(`Restore ${tokenPath} before renaming tokens.`);
  checkRenameSources(declaredTokens(tokens.toString('utf8')), batch);
  const next = { ...state, files: { ...state.files }, tokenRenames: [...(state.tokenRenames ?? []), batch] };
  if (state.prunedTokens) next.prunedTokens = state.prunedTokens.map(name => renameTokens(name, [batch])).sort();
  if (state.skippedTokens) next.skippedTokens = state.skippedTokens.map(name => renameTokens(name, [batch])).sort();
  await checkEditionRenames(await editionFiles(state.edition), next);

  const declarations = [];
  const changes = [];
  for await (const path of projectTokenFiles(project, readdir)) {
    if (isSkillFile(path)) continue;
    const old = await projectFile(await projectPath(project, path));
    if (!old) continue;
    const text = old.toString('utf8');
    if (!Buffer.from(text).equals(old)) continue;
    declarations.push(...declaredTokens(text));
    const renamed = renameTokens(text, [batch]);
    if (renamed === text) continue;
    changes.push({ path, old, incoming: Buffer.from(renamed) });
    // Record the rename as a managed change only if the file matched its previous baseline.
    if (hash(old) === state.files[path]) next.files[path] = hash(renamed);
    if (path === tokenPath) trackTheme(state, next, old, renamed);
  }
  checkRenameCollisions(declarations, batch);
  Object.assign(result,{batch,files:changes.map(c=>c.path)});
  for (const [from, to] of batch) log(`  ${from} → ${to}`);
  for (const { path } of changes) log(`  Update ${path}`);
  log(`  Update ${statePath}`);
  if (!apply) {
    log('Preview only. No files changed.');
    return;
  }
  if (!await confirm(`Rename tokens in ${changes.length} file(s)?`)) {
    log('Token rename cancelled.');
    return;
  }
  await withProjectLock(project, async () => {
    const assertUnchanged = async ({ path, old }) => {
      if (!(await projectFile(await projectPath(project, path)))?.equals(old)) {
        throw new Error(`${path} changed after the preview. Run the command again.`);
      }
    };
    await assertUnchanged({ path: statePath, old: manifest });
    for (const change of changes) await assertUnchanged(change);
    await backupFiles(project, 'token-rename-', [{ path: statePath, old: manifest }, ...changes]);
    const applied = [];
    try {
      for (const change of changes) {
        await assertUnchanged(change);
        await replaceFile(await projectPath(project, change.path), change.incoming);
        applied.push(change);
      }
      await replaceFile(manifestPath, `${JSON.stringify(next, null, 2)}\n`);
    } catch (error) {
      const failed = [];
      for (const change of applied.reverse()) {
        try {
          const path = await projectPath(project, change.path);
          if (!(await projectFile(path))?.equals(change.incoming)) throw new Error('File changed during rename.');
          await replaceFile(path, change.old);
        } catch {
          failed.push(change.path);
        }
      }
      if (failed.length) throw new Error(`${error.message}\nCheck these paths against the backup:\n${failed.join('\n')}`);
      throw error;
    }
    log(`Renamed tokens in ${changes.length} file(s). Future Zerone installs and updates will reuse these names.`);
  });
}

async function matchesInstalledSource(path, contents, recorded, bundled, state) {
  if (hash(contents) === recorded) return true;
  const parser = path.endsWith('.css') ? 'css' : path.endsWith('.tsx') ? 'typescript' : null;
  if (!parser || !recorded || !bundled) return false;

  const original = await readEditionFile(bundled, path, state);
  const bundledText = original.toString('utf8');
  const matchesRecord = (text) => {
    const lf = text.replace(/\r\n/g, '\n');
    return hash(text) === recorded || hash(lf) === recorded || hash(lf.replace(/\n/g, '\r\n')) === recorded;
  };
  // Older manifests only record raw hashes. Compare against the bundled source only if it matches that baseline.
  const originalText = matchesRecord(bundledText) ? bundledText : bundledText.replaceAll(assetRoot.slice(6) + '/', '/assets/');
  if (!matchesRecord(originalText)) return false;

  const { format } = await import('prettier');
  const options = { parser, endOfLine: 'lf' };
  try {
    const [expected, current] = await Promise.all([
      format(originalText, options),
      format(contents.toString('utf8'), options),
    ]);
    return expected === current;
  } catch {
    return false;
  }
}

async function legacyAssetChanges(project, state, scope) {
  const changes = [];
  for (const [, target] of scope) {
    if (!target.startsWith(`${assetRoot}/`)) continue;
    const path = publicAssets + target.slice(assetRoot.length + 1);
    if (!Object.hasOwn(state.files, path)) continue;
    const destination = await projectPath(project, path);
    const old = await projectFile(destination);
    if (old && hash(old) !== state.files[path]) {
      log(`  Keep ${path} (local edits)`);
      continue;
    }
    if (old) changes.push({ path, destination, old, incoming: null });
  }
  return changes;
}

async function obsoleteDependency(project, state, files, changes, filename) {
  const path = `${sourcePath}/${filename}`;
  if (files.some(([, candidate]) => candidate === path) || !Object.hasOwn(state.files, path)) return null;
  const destination = await projectPath(project, path);
  const old = await projectFile(destination);
  if (!old || hash(old) !== state.files[path]) return null;
  const linked = [];
  const references = await usageFiles(project, new Map(changes.map(({ path, incoming }) => [path, incoming])), path => linked.push(path));
  if (linked.length || [...references].some(([name, text]) => name !== path && text.includes(filename.replace(/\.tsx$/, '')))) {
    log(`  Keep ${path} (still referenced or linked paths need review)`);
    return null;
  }
  return { path, destination, old, incoming: null };
}

// Use the original distribution, not the app's edited sheet, to identify
// compatible custom values. Older installs can verify their copy by hash.
async function reconcileTokens(state, old, target, switching) {
  const excluded = new Set([...(state.prunedTokens ?? []), ...(state.skippedTokens ?? [])]);
  const recorded = readBase(state);
  const raw = recorded ?? await bundledTokens(await editionFiles(state.edition), state);
  let base = excluded.size ? tokenSheet(withoutTokens(raw, excluded)) : raw;
  if (!recorded && hash(base.css) !== state.files[tokenPath]) {
    if (switching) {
      mark('conflicts',tokenPath);
      throw Error('Cannot verify the previous edition of ' + tokenPath + '. Review the installation before switching.');
    }
    // No trustworthy historical values. Only add missing names, never overwrite a local value.
    base = tokenSheet(old.toString('utf8'));
    log('  Previous token values unavailable. Only missing tokens will be added.');
    const local = base;
    const known = new Set(local.byName.keys());
    const release = tokenSheet(target.toString('utf8'));
    if (![...known].some(key=>release.byName.has(key))) {
      mark('conflicts',tokenPath);
      throw Error('Unrecognized ' + tokenPath + '. Check local edits before updating.');
    }
    const additions = new Set([...release.byName.keys()].filter(n => !known.has(n)));
    result.tokenMerge = { added:[...additions], legacy:true };
    if (additions.size) log('  Add ' + additions.size + ' missing tokens.');
    return Buffer.from(withTokens(local, release, additions));
  }
  const { incoming, ...review } = mergeTheme(old, base, target, switching, tokenPath);
  result.tokenMerge = review;
  for (const name of review.conflicts) {
    mark('conflicts',name);
    log('  Keep ' + name + ' (changed locally and upstream)');
  }
  for (const name of review.deferred) mark('skipped',name);
  if (review.incompatible.length) {
    for (const name of review.incompatible) mark('conflicts',name);
    throw Error('Cannot transfer incompatible edits from ' + tokenPath + ': ' + review.incompatible.join(', '));
  }
  log('  Tokens: ' + review.retained.length + ' local values kept, ' + review.added.length +
    ' added, ' + review.replaced.length + ' refreshed.');
  return incoming;
}

async function switchEdition(project, edition, files) {
  const manifestPath = await projectPath(project, statePath);
  const manifest = await projectFile(manifestPath);
  if (!manifest) throw new Error('Install Zerone with zerone init or zerone add before using switch.');
  const state = parseInstallState(manifest);
  await checkEditionRenames(files, state);
  if (state.edition === edition) {
    log(`This app already uses Zerone ${edition}.`);
    return;
  }

  const { files: scope, restored } = await managedScope(files, state);
  const destinations = new Map(scope.map(([from, path]) => [path, from]));
  const installedSources = new Map((await editionFiles(state.edition)).map(([from, path]) => [path, from]));
  for (const path of installedSources.keys()) {
    if (Object.hasOwn(state.files, path) && !destinations.has(path)) destinations.set(path, null);
  }

  const changes = [];
  const conflicts = [];
  const next = { ...state, edition, assetRoot, files: { ...state.files },
    tokenBaseline: await snapshotTokens(files), sourceVersion: packageMetadata.version };
  for (const key of ['prunedComponents', 'skippedComponents']) rememberPrune(next, key, (state[key] ?? []).filter(name => !restored.includes(name)));
  for (const [path, from] of destinations) {
    if (path === tokenPath) continue;
    const destination = await projectPath(project, path);
    const old = await projectFile(destination);
    const incoming = from ? await readEditionFile(from, path, state) : null;
    if (incoming) next.files[path] = hash(incoming);
    else delete next.files[path];
    if (old === incoming || (old && incoming && old.equals(incoming))) { mark('unchanged',path); continue; }
    if (old && !await matchesInstalledSource(path, old, state.files[path], installedSources.get(path), state)) {
      conflicts.push(path);
      continue;
    }
    changes.push({ path, destination, old, incoming });
  }
  {
    const destination = await projectPath(project, tokenPath);
    const { old, incoming: target, restored: tokens } = await planPrunedTokens(project, files, state, changes, true);
    const incoming = old && hash(old) !== state.files[tokenPath] && !old.equals(target)
      ? await reconcileTokens(state, old, target, true) : target;
    if (!old?.equals(incoming)) changes.push({ path: tokenPath, destination, old, incoming });
    else mark('unchanged',tokenPath);
    next.files[tokenPath] = hash(target);
    trackTheme(state, next, old, incoming);
    for (const key of ['prunedTokens', 'skippedTokens']) rememberPrune(next, key, (state[key] ?? []).filter(name => !tokens.includes(name)));
  }
  if (conflicts.length) {
    for (const path of conflicts) mark('conflicts',path);
    throw new Error(`Existing files differ from the recorded installation. Move or merge them before switching:\n${conflicts.map(path => `  ${path}`).join('\n')}`);
  }
  for (const removal of await legacyAssetChanges(project, state, scope)) {
    changes.push(removal);
    delete next.files[removal.path];
  }
  for (const filename of ['LucideIconData.tsx', 'Button.profile.css']) {
    const obsolete = await obsoleteDependency(project, state, files, changes, filename);
    if (!obsolete) continue;
    changes.push(obsolete);
    delete next.files[obsolete.path];
  }

  log(`Switch Zerone ${state.edition} to ${edition}:`);
  for (const name of restored) log(`  Restore component ${name} (required by an installed component)`);
  for (const { path, old, incoming } of changes) {
    const action = !incoming ? 'Remove' : old ? 'Replace' : 'Add';
    log(`  ${action} ${path}`);
  }
  log(`  Update ${statePath}`);
  const installIcons = await iconDependencyNeeded(project, scope);
  const packageFiles = installIcons ? await projectPackageFiles(project) : [];
  if (installIcons) log(`  Install lucide-react@${lucideVersion}`);
  if (flags['dry-run']) return plan(changes, installIcons);
  if (!await confirm('Switch editions?')) {
    cancel('Switch cancelled.');
    return;
  }

  await withProjectLock(project, async () => {
    if (!(await projectFile(await projectPath(project, statePath)))?.equals(manifest)) {
      throw new Error('The installation record changed after the preview. Run the command again.');
    }
    for (const { path, old } of [...changes, ...packageFiles]) {
      const file = await projectFile(await projectPath(project, path));
      if (old ? !file?.equals(old) : file) throw new Error(`${path} changed after the preview. Run the command again.`);
    }
    await backupFiles(project, 'switch-', [
      { path: statePath, old: manifest },
      ...changes.filter(({ old }) => old),
      ...packageFiles.filter(({ old }) => old),
    ]);

    await ensureIconDependency(project, scope);

    const applied = [];
    try {
      for (const change of changes) {
        const { path, destination, old, incoming } = change;
        const file = await projectFile(await projectPath(project, path));
        if (old ? !file?.equals(old) : file) throw new Error(`${path} changed during the switch.`);
        if (!incoming) await unlink(destination);
        else if (old) await replaceFile(destination, incoming);
        else {
          await mkdir(dirname(destination), { recursive: true });
          await writeFile(destination, incoming, { flag: 'wx' });
        }
        applied.push(change);
      }
      await replaceFile(manifestPath, `${JSON.stringify(next, null, 2)}\n`);
    } catch (error) {
      const failedRestores = [];
      for (const { path, old } of applied.reverse()) {
        try {
          const destination = await projectPath(project, path);
          if (old) await replaceFile(destination, old);
          else await unlink(destination);
        } catch {
          failedRestores.push(path);
        }
      }
      if (failedRestores.length) {
        throw new Error(`${error.message}\nRestore these paths using the backup or remove files added by the switch:\n${failedRestores.join('\n')}`);
      }
      throw error;
    }
    recordChanges(changes);
    log(`Switched to Zerone ${edition}: ${changes.length} files changed.`);
  });
}

async function upgradeProject(project) {
  const installed = await readInstallState(project);
  const edition = installed?.edition ?? await legacyEdition(project);
  if (!edition) throw new Error('Install Zerone with zerone init or zerone add before running upgrade.');
  const packageFiles = await projectPackageFiles(project);
  const dependency = currentZeroneDependency(JSON.parse(packageFiles[0].old));
  const currentCommit = lockedZeroneCommit(packageLock(packageFiles));
  await withLatestZeroneRelease(async release => {
    const installCli = release.registry ? packageMetadata.version !== release.spec : currentCommit !== release.commit || !isPinnedZeroneRelease(dependency.spec, release);
    log(installCli
      ? `  Install Zerone CLI ${release.tag} (${release.registry ? "npm" : release.commit.slice(0, 8)}) and update ${edition}.`
      : `  Zerone CLI already points to ${release.tag}. Checking installed ${edition} files.`);
    const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
    const answers = input[Symbol.asyncIterator]();
    const ask = async message => {
      if (flags.yes) return true;
      process.stdout.write(`${message} [y/N] `);
      const { value } = await answers.next();
      return /^y(es)?$/i.test(value?.trim() ?? '');
    };
    try {
      const upgrade = { ...release, installCli, dependency, packageFiles, ask };
      await update(project, edition, await editionFiles(edition, release.directory), [], false, upgrade);
    } finally {
      input.close();
    }
  }, manager);
}

async function chooseUpgradeAdditions(project, edition, files, state, ask) {
  const previous = await editionFiles(edition);
  const previousComponents = componentCatalog(previous);
  const catalog = componentCatalog(files);
  const baseTokens = readBase(state) ?? await bundledTokens(previous, state);
  const releaseTokens = await bundledTokens(files, state);
  const old = await projectFile(await projectPath(project, tokenPath));
  const excluded = new Set([...(state.prunedTokens ?? []), ...(state.skippedTokens ?? [])]);
  const localTokens = tokenSheet(old?.toString('utf8') ?? withoutTokens(baseTokens, excluded));
  const skippedComponents = new Set(state.skippedComponents ?? []);
  const skippedTokens = new Set(state.skippedTokens ?? []);
  const newComponents = [];
  for (const [name, path] of catalog) {
    if (previousComponents.has(name) || Object.hasOwn(state.files, path) || state.prunedComponents?.includes(name) || skippedComponents.has(name)) continue;
    if (!await projectFile(await projectPath(project, path))) newComponents.push(name);
  }
  const newTokens = [...releaseTokens.byName.keys()].filter(name =>
    !baseTokens.byName.has(name) && !localTokens.byName.has(name) && !skippedTokens.has(name) && !state.prunedTokens?.includes(name));
  let selectedComponents = state.components;
  if (newComponents.length) {
    log(`  New components: ${newComponents.join(', ')}`);
    if (await ask(`Install ${newComponents.length} new component(s)?`)) {
      if (selectedComponents) selectedComponents = [...new Set([...selectedComponents, ...newComponents])].sort();
    } else for (const name of newComponents) {
      skippedComponents.add(name);
      mark('skipped',catalog.get(name));
    }
  }
  if (newTokens.length) {
    log('  New tokens:');
    for (const name of newTokens) log(`    ${name}`);
    if (!await ask(`Add ${newTokens.length} new token(s)?`)) {
      for (const name of newTokens) {
        skippedTokens.add(name);
        mark('skipped',name);
      }
    }
  }
  return { catalog, selectedComponents, skippedComponents, skippedTokens, baseTokens, releaseTokens, localTokens, old };
}

function changedFileDependencies({ path, incoming }) {
  const code = incoming.toString('utf8');
  return [...code.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|@import\s*)['"](\.\.?\/[\w./-]+)['"]/g)]
    .map(([, specifier]) => posix.join(posix.dirname(path), /\.[\w]+$/.test(specifier) ? specifier : `${specifier}.tsx`));
}

function deferUpgradeChanges(changes, choices, unavailableTokens) {
  const blocked = new Map();
  for (const name of choices.skippedComponents) {
    const path = choices.catalog.get(name);
    if (path) for (const candidate of componentPaths(path)) blocked.set(candidate, name);
  }
  const sources = changes.filter(({ path, incoming }) => incoming && path.startsWith(`${sourcePath}/`) && /\.(?:tsx|css)$/.test(path));
  const dependencies = new Map(sources.map(change => [change.path, changedFileDependencies(change)]));
  for (const { path, incoming } of sources) {
    const { roots } = tokenReferences([[path, incoming.toString('utf8')]], unavailableTokens);
    if (roots.size) blocked.set(path, roots.keys().next().value);
  }
  let changed;
  do {
    changed = false;
    for (const [path, imports] of dependencies) {
      if (blocked.has(path)) continue;
      const dependency = imports.find(name => blocked.has(name));
      if (!dependency) continue;
      blocked.set(path, dependency);
      changed = true;
    }
  } while (changed);
  return blocked;
}

async function planUpgradeTokens(project, state, choices, changes) {
  const { localTokens, baseTokens, releaseTokens, skippedTokens } = choices;
  const known = new Set(releaseTokens.byName.keys());
  const sources = await usageFiles(project, new Map(changes.map(({ path, incoming }) => [path, incoming])));
  const { roots, review } = tokenReferences(sources, known);
  for (const name of known) {
    if (!baseTokens.byName.has(name) && !skippedTokens.has(name)) roots.set(name, tokenPath);
  }
  const referenced = tokenClosure([releaseTokens], [...roots, ...review]);
  const pruned = new Set(state.prunedTokens ?? []);
  const result = planTokenUpgrade(localTokens, baseTokens, releaseTokens, skippedTokens, pruned, referenced);
  const sheet = tokenSheet(result.css);
  const unavailable = new Set([...known].filter(name => !sheet.byName.has(name)));
  const restored = [...pruned].filter(name => sheet.byName.has(name));
  return { ...result, unavailable, referenced, restored, incoming: Buffer.from(result.css) };
}

async function planSkillUpgrade(project, files, state, release) {
  const changes = [];
  const entries = files.filter(([, path]) => path.startsWith(`${skillPath}/`))
    .map(([from, path]) => ({ from, relativePath: path.slice(skillPath.length + 1), source: path }));
  // ZIP installs may also contain the license and reference styles for both editions.
  for (const relativePath of Object.keys(skillBaseline.files).filter(path => path === 'LICENSE' || path.startsWith('assets/'))) {
    const source = relativePath.replace(/^assets\//, 'editions/');
    entries.push({ from: join(release.directory, source), relativePath, source, optional: true });
  }
  for (const root of skillPaths) {
    const destination = await existingFile(await projectPath(project, root));
    if (!destination && (root !== skillPath || state.components)) continue;
    const record = root === skillPath ? null : await projectFile(await projectPath(project, skillRecordPath(root)));
    const standalone = record ? JSON.parse(record).files : {};
    for (const { from, relativePath, source, optional } of entries) {
      const path = `${root}/${relativePath}`;
      const old = await projectFile(await projectPath(project, path));
      if (optional && !old) continue;
      const read = file => optional ? readFile(file) : readEditionFile(file, path, state);
      const incoming = await read(from);
      if (old?.equals(incoming)) { mark('unchanged', path); continue; }
      if (old) {
        const digest = skillHash(old);
        let unchanged = hash(old) === state.files[path] || digest === standalone[relativePath];
        if (!unchanged && !state.files[path] && !standalone[relativePath]) {
          const previousPath = join(repository, source);
          unchanged = matchesSkillBaseline(relativePath, digest);
          if (!unchanged && await existingFile(previousPath)) {
            const previous = await readFile(previousPath);
            unchanged = digest === skillHash(previous);
            if (!unchanged && !optional && state.tokenRenames?.length) {
              unchanged = digest === skillHash(renameTokens(previous.toString('utf8'), state.tokenRenames));
            }
          }
        }
        if (!unchanged) {
          mark('skipped',path);
          log(`  Skip ${path} (local edits or unknown Skill version)`);
          continue;
        }
      }
      const status = old ? 'Update' : 'Add';
      log(`  ${status} ${path}`);
      changes.push({ path, old, incoming, status });
    }
  }
  return changes;
}

async function update(project, edition, files, targets, overwrite, upgrade) {
  const stored = await readInstallState(project);
  const installedEdition = stored?.edition ?? await legacyEdition(project);
  if (!installedEdition) throw new Error('Install Zerone in this app with zerone init or zerone add before updating.');
  checkEdition(installedEdition, edition);
  const state = stored ?? { edition, files: {} };
  await checkEditionRenames(files, state);
  const choices = upgrade ? await chooseUpgradeAdditions(project, edition, files, state, upgrade.ask) : null;
  const scopeState = choices ? { ...state, components: choices.selectedComponents, skippedComponents: [...choices.skippedComponents] } : state;
  const { files: scope, restored: requiredComponents } = await managedScope(files, scopeState);
  const restored = requiredComponents.filter(name => !choices?.skippedComponents.has(name));

  const selected = new Set(targets.length ? [] : scope);
  for (const target of targets) {
    const match = files.find(([, path]) => path === target || path === `${sourcePath}/${target}`);
    if (!match) throw new Error(`Zerone ${edition} does not ship ${target}.`);
    if (!scope.includes(match) && !Object.hasOwn(state.files, match[1])) {
      throw new Error(`${target} is outside this installation. Use zerone add to install its component.`);
    }
    selected.add(match);
  }
  if (targets.length && restored.length) {
    for (const file of await componentFiles(files, componentCatalog(files), restored)) {
      if (!Object.hasOwn(state.files, file[1])) selected.add(file);
    }
  }
  for (const name of restored) log(`  Restore component ${name} (required by an installed component)`);
  const changes = [];
  let pendingLegacyReferences = false;
  let updateTokens = false;
  for (const [from, path] of selected) {
    if (upgrade && path.startsWith(`${skillPath}/`)) continue;
    if (path === tokenPath) {
      updateTokens = true;
      continue;
    }
    const destination = await projectPath(project, path);
    const old = await projectFile(destination);
    const incoming = await readEditionFile(from, path, state);
    const usesLegacyAssets = old && state.assetRoot !== assetRoot && /\.(?:tsx|css)$/.test(path) &&
      old.toString('utf8').replaceAll(assetRoot.slice(6) + '/', '').includes('/assets/');
    if (targets.length && usesLegacyAssets) throw new Error(assetMigration);
    if (old?.equals(incoming)) { mark('unchanged', path); continue; }
    const baseline = state.files[path];
    const edited = old && baseline && hash(old) !== baseline;
    if (old && !baseline && flags.yes) throw Error('Cannot replace an untracked file with --yes: '+path);
    if (edited && !overwrite) {
      mark('skipped',path);
      pendingLegacyReferences ||= Boolean(usesLegacyAssets);
      log(`  Skip ${path} (local edits, use --overwrite to include)`);
      continue;
    }
    const status = !old ? 'Add' : edited ? 'Replace local edits' : baseline ? 'Update' : 'Replace (previous version untracked)';
    if (!upgrade) log(`  ${status} ${path}`);
    changes.push({ path, old, incoming, status });
  }
  const excludedTokens = state.prunedTokens?.length || state.skippedTokens?.length;
  let nextTokenHash;
  let restoredTokens = [];
  if (choices) {
    const firstPass = await planUpgradeTokens(project, state, choices, changes);
    const blocked = deferUpgradeChanges(changes, choices, firstPass.unavailable);
    for (let index = changes.length - 1; index >= 0; index--) {
      const { path } = changes[index];
      if (!blocked.has(path)) continue;
      mark('skipped',path);
      log(`  Skip ${path} (needs ${blocked.get(path)})`);
      changes.splice(index, 1);
    }
    for (const { path, status } of changes) log(`  ${status} ${path}`);
    const plan = blocked.size ? await planUpgradeTokens(project, state, choices, changes) : firstPass;
    for (const name of plan.conflicts) mark('conflicts',name);
    for (const name of plan.defer.keys()) mark('skipped',name);
    for (const name of plan.conflicts) log(`  Keep ${name} (local value differs from the original release)`);
    for (const [name, dependency] of plan.defer) log(`  Skip ${name} (needs ${dependency})`);
    for (const name of plan.replace) log(`  Update ${name}`);
    for (const name of plan.add) log(plan.restored.includes(name)
      ? `  Restore ${name} (required by ${plan.referenced.get(name)})` : `  Add ${name}`);
    restoredTokens = plan.restored;
    const { old } = choices;
    if (!old?.equals(plan.incoming)) {
      log(`  ${old ? 'Update' : 'Add'} ${tokenPath}`);
      changes.push({ path: tokenPath, old, incoming: plan.incoming, keepBaseline: Boolean(old && hash(old) !== state.files[tokenPath]) });
    } else mark('unchanged',tokenPath);
  } else if (updateTokens || excludedTokens) {
    const {old, incoming: target, restored: tokens} = await planPrunedTokens(project, files, state, changes, updateTokens);
    restoredTokens = tokens;
    const edited = old && hash(old) !== state.files[tokenPath];
    if (old && !state.files[tokenPath] && flags.yes && !old.equals(target))
      throw Error('Cannot replace an untracked file with --yes: ' + tokenPath);
    const preserve = updateTokens && edited && !overwrite && !old.equals(target);
    const incoming = preserve ? await reconcileTokens(state,old,target,false) : target;
    if (!old?.equals(incoming)) {
      const action = !old ? 'Add' : edited && overwrite ? 'Replace local edits' : 'Update';
      log('  ' + action + ' ' + tokenPath);
      changes.push({ path: tokenPath, old, incoming, keepBaseline: !!edited && !updateTokens });
      if (updateTokens) nextTokenHash = hash(target);
    } else {
      mark('unchanged',tokenPath);
      if (preserve) log('  Skip ' + tokenPath + ' (local values preserved, no incoming changes)');
    }
  }
  if (upgrade) changes.push(...await planSkillUpgrade(project, files, state, upgrade));

  const completeAssetMigration = !targets.length && !pendingLegacyReferences;
  if (completeAssetMigration) {
    for (const change of await legacyAssetChanges(project, state, scope)) {
      log(`  Remove ${change.path} (moved to ${assetRoot}/)`);
      changes.push(change);
    }
    for (const filename of ['LucideIconData.tsx', 'Button.profile.css']) {
      const obsolete = await obsoleteDependency(project, state, files, changes, filename);
      if (!obsolete) continue;
      log(`  Remove ${obsolete.path} (obsolete dependency)`);
      changes.push(obsolete);
    }
  }
  if (!targets.length && !state.components) {
    const old = await readLegacyDocument(await projectPath(project, legacyDocumentPath));
    if (old && isOriginalLegacyDocument(old, edition)) {
      log(`  Remove ${legacyDocumentPath} (replaced by ${skillPath}/)`);
      changes.push({ path: legacyDocumentPath, old, incoming: null });
    } else if (old) {
      log(`  Keep ${legacyDocumentPath} (differs from the original CLI copy)`);
    }
  }
  const sourceVersion = upgrade?.tag.replace(/^v/, '') ?? packageMetadata.version;
  const nextBase = updateTokens ? await snapshotTokens(files) : null;
  const recordVersion = !targets.length && state.sourceVersion !== sourceVersion;
  const recordAssetRoot = completeAssetMigration && state.assetRoot !== assetRoot;
  const recordRelease = upgrade && (state.release?.tag !== upgrade.tag || state.release?.commit !== upgrade.commit);
  const skippedChanged = choices && (choices.skippedComponents.size !== (state.skippedComponents?.length ?? 0) || choices.skippedTokens.size !== (state.skippedTokens?.length ?? 0));
  const selectionChanged = choices && choices.selectedComponents !== state.components;
  const installIcons = await iconDependencyNeeded(project, scope);
  const packageFiles = upgrade?.installCli ? upgrade.packageFiles : installIcons ? await projectPackageFiles(project) : [];
  if (installIcons) log(`  Install lucide-react@${lucideVersion}`);
  if (flags['dry-run']) return plan(changes, installIcons);
  if (!changes.length && !recordVersion && !recordAssetRoot && !recordRelease && !upgrade?.installCli && !restored.length && !restoredTokens.length && !skippedChanged && !selectionChanged && !installIcons) {
    log('No files to update.');
    return;
  }
  if (!await (upgrade?.ask ?? confirm)(upgrade ? `Apply Zerone ${upgrade.tag} upgrade?` : 'Apply these updates?')) {
    cancel('Update cancelled.');
    return;
  }

  await withProjectLock(project, async () => {
    const current = await installState(project, edition);
    if (JSON.stringify(current) !== JSON.stringify(state)) {
      throw new Error('The installation record changed after the preview. Run the command again.');
    }
    for (const { path, old } of [...changes, ...packageFiles]) {
      const file = await projectFile(await projectPath(project, path));
      if (old ? !file?.equals(old) : file) throw new Error(`${path} changed after the preview. Run the command again.`);
    }

    const replaced = changes.filter(({ old }) => old);
    if (upgrade) {
      const manifest = await projectFile(await projectPath(project, statePath));
      const packageBackups = packageFiles.filter(({ old }) => old);
      await backupFiles(project, 'upgrade-', [...packageBackups, ...replaced, ...(manifest ? [{ path: statePath, old: manifest }] : [])]);
      if (upgrade.installCli || installIcons) {
        await packageTransaction(project, packageFiles, async () => {
          if (upgrade.installCli) {
            if (upgrade.registry) await installDependency(project, registryName, upgrade.spec, upgrade.dependency.save);
            else if (manager === 'npm') await upgrade.install(project, upgrade.dependency.save);
            else await installDependency(project, 'zerone-library-source', upgrade.spec, upgrade.dependency.save);
          }
          await ensureIconDependency(project, scope, true);
          if (upgrade.installCli && upgrade.registry) {
            const lock = (await projectPackageFiles(project)).slice(1).find(f => f.old)?.old?.toString();
            const installedCli = JSON.parse(await readFile(join(project, 'node_modules', registryName, 'package.json'), 'utf8'));
            const locked = manager === 'npm'
              ? JSON.parse(lock ?? '{}').packages?.['node_modules/' + registryName]?.version === upgrade.spec
              : lock?.includes(registryName + '@' + upgrade.spec) || lock?.includes(registryName + '@npm:' + upgrade.spec);
            if (!locked || installedCli.name !== registryName || installedCli.version !== upgrade.spec)
              throw Error('The installed CLI or lockfile does not match the selected registry release.');
          }
          if (upgrade.installCli && !upgrade.registry && lockedZeroneCommit(packageLock(await projectPackageFiles(project))) !== upgrade.commit)
            throw Error(manager + ' did not lock the previewed Zerone commit.');
        });
        if (upgrade.installCli) log('Installed Zerone CLI ' + upgrade.tag + '.');
      }
    } else if (replaced.length || restored.length || restoredTokens.length || installIcons) {
      const manifest = updateTokens || restored.length || restoredTokens.length ? await projectFile(await projectPath(project, statePath)) : null;
      await backupFiles(project, 'update-', [...replaced, ...packageFiles.filter(({ old }) => old), ...(manifest ? [{ path: statePath, old: manifest }] : [])]);
    }

    if (!upgrade) await ensureIconDependency(project, scope);

    let applied = 0;
    let completed = false;
    try {
      for (const { path, old, incoming, keepBaseline } of changes) {
        const destination = await projectPath(project, path);
        if (old && !(await projectFile(destination))?.equals(old)) throw new Error(`${path} changed during the update.`);
        if (incoming === null) {
          await unlink(destination);
          delete current.files[path];
        } else if (old) {
          await replaceFile(destination, incoming);
          if (!keepBaseline) current.files[path] = hash(incoming);
        } else {
          await mkdir(dirname(destination), { recursive: true });
          await writeFile(destination, incoming, { flag: 'wx' });
          current.files[path] = hash(incoming);
        }
        applied++;
      }
      completed = true;
    } finally {
      if (completed && nextBase) current.tokenBaseline = nextBase;
      if (completed && nextTokenHash) current.files[tokenPath] = nextTokenHash;
      const themeChange = changes.slice(0, applied).find(({path}) => path === tokenPath);
      if (themeChange) trackTheme(state, current, themeChange.old, themeChange.incoming);
      if (completed && recordVersion) current.sourceVersion = sourceVersion;
      if (completed && recordAssetRoot) current.assetRoot = assetRoot;
      if (completed && recordRelease) current.release = { tag: upgrade.tag, commit: upgrade.commit };
      if (completed && selectionChanged) current.components = choices.selectedComponents;
      if (completed && (restored.length || restoredTokens.length || skippedChanged)) {
        rememberPrune(current, 'prunedComponents', (state.prunedComponents ?? []).filter(name => !restored.includes(name)));
        rememberPrune(current, 'prunedTokens', (state.prunedTokens ?? []).filter(name => !restoredTokens.includes(name)));
        rememberPrune(current, 'skippedComponents', [...(choices?.skippedComponents ?? state.skippedComponents ?? [])].filter(name => !restored.includes(name)));
        rememberPrune(current, 'skippedTokens', [...(choices?.skippedTokens ?? state.skippedTokens ?? [])].filter(name => !restoredTokens.includes(name)));
      }
      if (applied || (completed && (recordVersion || recordAssetRoot || recordRelease || restored.length || restoredTokens.length || skippedChanged || selectionChanged))) {
        await replaceFile(await projectPath(project, statePath), `${JSON.stringify(current, null, 2)}\n`);
      }
    }
    recordChanges(changes);
    if (upgrade?.installCli) mark('updated', 'package.json');
    log(`Zerone ${edition}: ${applied} files updated.`);
  });
}

try {
  const { values, positionals, tokens } = parseArgs({
    allowPositionals: true,
    tokens: true,
    options: Object.fromEntries(
      Object.entries(options).map(([key, [placeholder]]) => [
        key,
        {
          type: placeholder ? 'string' : 'boolean',
          ...(key === 'help' ? { short: 'h' } : key === 'yes' ? { short: 'y' } : {}),
        },
      ]),
    ),
  });
  flags = values;
  const name = positionals.join(' ');
  const item = commands
    .filter(c => name === c.name || name.startsWith(c.name + ' '))
    .sort((a, b) => b.name.length - a.name.length)[0];
  if (values.help || !process.argv[2]) {
    if (values.json) console.log(JSON.stringify({ ok: true, commands: item ? [item] : commands, options }));
    else console.log(help(item));
  } else {
    if (!item) throw Error(usage);
    const cmd = item.name;
    const targets = positionals.slice(cmd.split(' ').length);
    const project = process.cwd();
    const preview =
      values['dry-run'] ||
      (!values.apply && (cmd === 'prune' || (cmd === 'token rename' && targets[1] !== 'to' && !values.and)));
    const readOnly = ['list', 'info', 'doctor', 'status', 'token group list', 'token list'].includes(cmd);
    for (const key of Object.keys(values)) {
      if (!item.options.includes(key)) throw Error('Unexpected --' + key + '. ' + help(item));
      if (options[key][0] && !values[key].trim()) throw Error('Empty --' + key);
    }
    const reportable = ['update','upgrade','skill update','switch','theme set'].includes(cmd);
    if (values.json && !readOnly && !preview && !(reportable && values.yes))
      throw Error(reportable ? 'For --json, use --dry-run where supported or --yes for approved changes.' : '--json requires a read-only command or a preview. Use --dry-run.');
    if (values.apply && values['dry-run']) throw Error('Choose either --apply or --dry-run.');
    if (values.yes && values.overwrite)
      throw Error('--yes cannot override local edits. Review --overwrite interactively.');
    if (tokens.filter(t => t.name === 'path').length > 1) throw Error(usage);
    if (
      (!item.args && targets.length) ||
      (['move', 'info'].includes(cmd) && targets.length !== 1) ||
      (cmd === 'update' && (values.all ? targets.length : !targets.length)) ||
      (cmd === 'add' && !targets.length)
    )
      throw Error(help(item));
    if (values.edition !== undefined && !Object.hasOwn(legacyDocumentHashes, values.edition))
      throw Error('Choose --edition 2.0 or 2.0-lite.');
    if (values.palette && !values.color) throw Error('--palette requires --color.');
    if (cmd === 'theme set' && !(values.color || values.font)) throw Error(help(item));
    if (cmd.startsWith('skill ')) {
      result = { command: cmd, preview: false };
      if (targets.length > 1 || (targets.length && targets[0] !== 'claude')) throw Error(usage);
      await syncSkill(project, positionals[1], targets[0]);
    } else {
      const discovery = cmd === 'list' || cmd === 'info';
      if (!discovery && !(await existingFile(join(project, 'package.json')))?.isFile())
        throw Error('Run this command from your React app folder containing package.json.');
      if (!discovery) manager = await detectManager(project, !readOnly && !preview && !values.json);
      const raw = await projectFile(await projectPath(project, statePath));
      const stored = raw && parseInstallState(raw);
      const previous = stored?.edition ?? (await legacyEdition(project));
      const edition = values.edition ?? (cmd === 'switch' ? undefined : previous);
      if (!edition && ['init', 'add', 'switch', 'update', 'info', 'list'].includes(cmd))
        throw Error(
          'Choose --edition 2.0 or --edition 2.0-lite ' +
            (cmd === 'switch' ? 'to switch editions.' : 'for the first installation.'),
        );
      let layout = installationPaths(stored?.paths?.components);
      if (previous && values.path !== undefined && installationPaths(values.path).components !== layout.components)
        throw Error('Installation already exists at ' + layout.components + '. Use zerone move to change paths.');
      if (!previous && ['init', 'add'].includes(cmd)) {
        layout = values.yes || preview ? installationPaths(values.path) : await choosePaths(values.path, edition);
        if (!layout) process.exit(0);
      }
      usePaths(layout);
      result = { command: cmd, edition, preview: Boolean(preview) };
      if (stored && !readOnly && cmd !== 'move' && !(await existingFile(await projectPath(project, sourcePath))))
        throw Error(
          'Missing installation directory ' + sourcePath + '. Run npx zerone status to check for a manual rename.',
        );
      const args = tokens.flatMap(t =>
        t.kind === 'positional' ? [t.value] : t.kind === 'option' && t.name === 'and' ? ['--and'] : [],
      );
      if (cmd === 'theme set') {
        await setProjectTheme(project, raw, stored);
      } else if (cmd === 'status' || cmd === 'doctor') {
        await status(project, cmd === 'doctor');
      } else if (discovery) {
        const names = [...componentCatalog(await editionFiles(edition)).keys()];
        const data = discover(names, values, targets[0]);
        if (cmd === 'list') {
          result.components = data;
          log(data.map(c => c.name).join('\n') || 'No matching components.');
        } else {
          result.component = data;

          log(
            data.symbol +
              ' · ' +
              data.category +
              ' · ' +
              data.sizing +
              '\n' +
              Object.entries(data.props)
                .map(
                  ([key, p]) =>
                    '  ' +
                    key +
                    (p.required ? '' : '?') +
                    ': ' +
                    p.type +
                    (key in data.defaults ? ' = ' + data.defaults[key] : ''),
                )
                .join('\n'),
          );
          const { imports, slots, collection } = data.composition;
          log(usageHint(data.name));
          if (collection) log('Collection prop: ' + collection);
          if (slots.length) log('Slots: ' + slots.join(', '));
          for (const file of new Set(Object.values(imports))) {
            const exports = Object.keys(imports).filter(k => imports[k] === file);
            log('Import { ' + exports.join(', ') + ' } from ' + sourcePath + '/' + file);
          }
          log('Dependencies: ' + (data.dependencies.join(', ') || 'none') + '\nExample: ' + data.example);
        }
      } else if (cmd === 'token list' || cmd === 'token group list') {
        const css = await projectFile(await projectPath(project, tokenPath));
        if (!css) throw Error('Missing ' + tokenPath + '. Install Zerone first.');
        const group = cmd === 'token group list';
        const rows = tokenInventory(css.toString(), group, values);
        result[group ? 'groups' : 'tokens'] = rows;
        log(
          rows
            .map(row =>
              group
                ? row.name + ' (' + row.count + ')'
                : row.name + '  ' + [...new Set(row.values.map(v => v.value))].join(' | '),
            )
            .join('\n') || 'No matching tokens.',
        );
      } else if (cmd === 'move') await moveInstallation(project, installationPaths(targets[0]), preview);
      else if (cmd === 'prune') await pruneProject(project, values.apply);
      else if (cmd === 'prune undo') await undoPrune(project, preview);
      else if (cmd === 'token group add') {
        if (args.slice(0, 3).join(' ') !== cmd) throw Error('Place --and between token groups.');
        await addProjectTokenGroups(project, parseTokenGroups(args.slice(3)), preview);
      } else if (cmd === 'token rename') {
        if (args.slice(0, 2).join(' ') !== cmd) throw Error('Place --and between token rename pairs.');
        const { batch, explicit } = parseRenamePairs(args.slice(2));
        result.preview = !(explicit || values.apply) || Boolean(preview);
        await renameProjectTokens(project, batch, !result.preview);
      } else if (cmd === 'add') await add(project, edition, [...new Set(targets.map(n => n.toLowerCase()))]);
      else if (cmd === 'upgrade') await upgradeProject(project);
      else {
        const files = await editionFiles(edition);
        if (cmd === 'init') await withProjectLock(project, () => install(project, edition, files));
        if (cmd === 'switch') await switchEdition(project, edition, files);
        if (cmd === 'update') await update(project, edition, files, targets.map(portable), values.overwrite);
      }
    }
    if (reportable) finishReport();
    if (cmd === 'upgrade') await clearReleaseCache();
    else if (cmd !== 'status' && !cmd.startsWith('skill ') && !values.json && process.stdout.isTTY &&
      !process.exitCode && !result.cancelled) await notifyRelease(project);
    if (values.json)
      console.log(JSON.stringify({ ...result, ok: !process.exitCode, ...(messages.length ? { messages } : {}) }));
  }
} catch (error) {
  if (['update','upgrade','skill update','switch','theme set'].includes(result.command)) finishReport(true);
  if (flags.json || process.argv.includes('--json')) console.log(JSON.stringify({ ...result, ok: false, error: error.message }));
  else console.error('Zerone: ' + error.message);
  process.exitCode = 1;
}
