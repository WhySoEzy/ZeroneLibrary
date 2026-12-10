#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, open, readFile, readdir, rename, rmdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { componentCatalog, componentFiles } from './zerone-components.mjs';
import { checkBundledRenames, checkRenameCollisions, checkRenameSources, declaredTokens, parseRenamePairs, projectTokenFiles, renameTokens, validateRenameBatch } from './zerone-token-renames.mjs';
import { currentZeroneDependency, isPinnedZeroneRelease, lockedZeroneCommit, withLatestZeroneRelease } from './zerone-upgrade.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));
const usage = `Usage:
  zerone init --edition <2.0|2.0-lite>
  zerone add <component> [component ...] [--edition <2.0|2.0-lite>]
  zerone list --edition <2.0|2.0-lite>
  zerone status
  zerone switch --edition <2.0|2.0-lite>
  zerone upgrade
  zerone update <file> [file ...] --edition <2.0|2.0-lite>
  zerone update --all --edition <2.0|2.0-lite>
  zerone token rename <old> to <new> [--and <old> to <new> ...] [--dry-run]
  Rename asks for confirmation. Use --dry-run for preview only.
  The older <old> <new> syntax previews unless you pass --apply.
  With update, use --overwrite to include locally edited files in the confirmation.`;
const sourcePath = 'src/zerone';
const publicAssets = 'public/assets/';
const assetRoot = `${publicAssets}zerone`;
const assetMigration = 'Run zerone update --all for the installed edition to migrate its assets first.';
const legacyDocumentPath = `${sourcePath}/zerone-library.md`;
const tokenPath = `${sourcePath}/zerone-tokens.css`;
const statePath = '.zerone/install.json';
const hash = (data) => createHash('sha256').update(data).digest('hex');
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

async function editionFiles(edition, distribution = repository) {
  const editionRoot = join(distribution, 'editions', edition);
  const assetsRoot = join(editionRoot, assetRoot);
  const source = (await readdir(editionRoot, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.(?:tsx|css)$/.test(entry.name))
    .map((entry) => entry.name);
  if (!source.includes('zerone-tokens.css') || !source.includes('Button.tsx')) {
    throw new Error(`The bundled Zerone ${edition} source is incomplete.`);
  }

  const skillPath = join('skills', 'zerone');
  const skillRoot = join(distribution, skillPath);
  const skill = await listFiles(skillRoot);
  if (!skill.includes('SKILL.md') || !skill.includes(join('references', 'setup-and-theming.md'))) {
    throw new Error('The bundled Zerone agent skill is incomplete.');
  }

  return [
    ...[...source, 'LUCIDE-LICENSE'].map((name) => [join(editionRoot, name), join(sourcePath, name)]),
    ...['LICENSE', 'THIRD_PARTY_NOTICES.md'].map((name) => [join(distribution, name), join(sourcePath, name)]),
    ...(await listFiles(assetsRoot)).map((name) => [join(assetsRoot, name), join(assetRoot, name)]),
    ...skill.map((name) => [join(skillRoot, name), join(skillPath, name)]),
  ].map(([from, path]) => [from, portable(path)]);
}

async function projectPath(project, path) {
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
  if (state.tokenRenames !== undefined) {
    if (!Array.isArray(state.tokenRenames)) throw new Error(`Invalid token renames in ${statePath}.`);
    state.tokenRenames.forEach(validateRenameBatch);
  }
  return state;
}

async function readInstallState(project) {
  const stored = await projectFile(await projectPath(project, statePath));
  return stored ? parseInstallState(stored) : null;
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
  const data = await readFile(from);
  if (!state.tokenRenames?.length || !/\.(?:css|tsx|md)$/.test(path)) return data;
  return Buffer.from(renameTokens(data.toString('utf8'), state.tokenRenames));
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

async function install(project, edition, files) {
  const state = await installState(project, edition);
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

  for (const [incoming, to] of pending) {
    await mkdir(dirname(to), { recursive: true });
    await writeFile(to, incoming, { flag: 'wx' });
  }

  delete state.components;
  state.assetRoot = assetRoot;
  await replaceFile(await projectPath(project, statePath), `${JSON.stringify(state, null, 2)}\n`);

  const legacyPath = await projectPath(project, legacyDocumentPath);
  const legacy = await readLegacyDocument(legacyPath);
  if (legacy) {
    if (isOriginalLegacyDocument(legacy, edition)) {
      await unlink(legacyPath);
      console.log('Replaced src/zerone/zerone-library.md with skills/zerone/.');
    } else {
      console.log('Kept the existing src/zerone/zerone-library.md because its content differs from the original CLI copy.');
    }
  }

  console.log(`Zerone ${edition}: ${pending.length} files copied, ${files.length - pending.length} already present.`);
  console.log('Import src/zerone/zerone-tokens.css once in your app, then import components from src/zerone.');
  console.log('Agent documentation is available at skills/zerone/SKILL.md.');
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
    const state = stored ?? { edition, files: {} };
    await checkEditionRenames(files, state);
    state.assetRoot = assetRoot;
    // An older project with copied components keeps its existing whole-edition update behavior.
    if (state.components || !previousEdition) {
      state.components = [...new Set([...(state.components ?? []), ...components])].sort();
    }
    const selected = await componentFiles(files, catalog, state.components ?? components);
    const pending = [];
    const kept = [];
    for (const [from, path] of selected) {
      const to = await projectPath(project, path);
      const existing = await projectFile(to);
      const incoming = await readEditionFile(from, path, state);
      if (existing && !existing.equals(incoming)) kept.push(path);
      if (!existing) pending.push([incoming, to]);
      // Keep recorded local edits. For an existing untracked file, use the shipped hash as a conservative baseline.
      if (!existing || !Object.hasOwn(state.files, path)) state.files[path] = hash(incoming);
    }
    // Record the intended selection before copying so a retry can finish a partial install.
    await replaceFile(await projectPath(project, statePath), `${JSON.stringify(state, null, 2)}\n`);
    for (const [incoming, to] of pending) {
      await mkdir(dirname(to), { recursive: true });
      await writeFile(to, incoming, { flag: 'wx' });
    }
    for (const path of kept) console.log(`  Keep ${path} (existing file differs)`);
    console.log(`Zerone ${edition}: ${components.join(', ')}. ${pending.length} files added.`);
    console.log('Import src/zerone/zerone-tokens.css followed by src/zerone/zerone-typography.css once at your app entry point.');
  });
}

async function status(project) {
  const state = await readInstallState(project);
  const edition = state?.edition ?? await legacyEdition(project);
  if (!edition) {
    console.log('No Zerone installation found.');
    return;
  }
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
    if (tracked && existing && hash(existing) !== state.files[path]) modified.push(path);
  }
  const installedComponents = [...componentCatalog(files)].filter(([, path]) => installed.has(path)).map(([name]) => name);
  console.log(`Edition: ${edition}`);
  console.log(`Installation: ${state?.components ? 'selected components' : state ? 'whole edition' : 'legacy (untracked)'}`);
  console.log(`Installed components: ${installedComponents.join(', ') || 'none'}`);
  if (state?.components) console.log(`Selected components: ${state.components.join(', ')}`);
  console.log(state ? `Locally modified files: ${modified.join(', ') || 'none'}` : 'Locally modified files: unknown without an installation record');
  if (missing.length) console.log(`Missing tracked files: ${missing.join(', ')}`);
}

async function confirm(message) {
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
  const backup = await mkdtemp(join(backups, prefix));
  for (const { path, old } of files) {
    const file = join(backup, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, old, { flag: 'wx' });
  }
  console.log(`Backup saved to ${portable(relative(project, backup))}/`);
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
  await checkEditionRenames(await editionFiles(state.edition), next);

  const declarations = [];
  const changes = [];
  for await (const path of projectTokenFiles(project, readdir)) {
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
  }
  checkRenameCollisions(declarations, batch);
  for (const [from, to] of batch) console.log(`  ${from} → ${to}`);
  for (const { path } of changes) console.log(`  Update ${path}`);
  console.log(`  Update ${statePath}`);
  if (!apply) {
    console.log('Preview only. No files changed.');
    return;
  }
  if (!await confirm(`Rename tokens in ${changes.length} file(s)?`)) {
    console.log('Token rename cancelled.');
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
    console.log(`Renamed tokens in ${changes.length} file(s). Future Zerone installs and updates will reuse these names.`);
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
  const originalText = matchesRecord(bundledText) ? bundledText : bundledText.replaceAll('/assets/zerone/', '/assets/');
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
      console.log(`  Keep ${path} (local edits)`);
      continue;
    }
    if (old) changes.push({ path, destination, old, incoming: null });
  }
  return changes;
}

async function switchEdition(project, edition, files) {
  const manifestPath = await projectPath(project, statePath);
  const manifest = await projectFile(manifestPath);
  if (!manifest) throw new Error('Install Zerone with zerone init or zerone add before using switch.');
  const state = parseInstallState(manifest);
  await checkEditionRenames(files, state);
  if (state.edition === edition) {
    console.log(`This app already uses Zerone ${edition}.`);
    return;
  }

  const scope = state.components ? await componentFiles(files, componentCatalog(files), state.components) : files;
  const destinations = new Map(scope.map(([from, path]) => [path, from]));
  const installedSources = new Map((await editionFiles(state.edition)).map(([from, path]) => [path, from]));
  for (const path of installedSources.keys()) {
    if (Object.hasOwn(state.files, path) && !destinations.has(path)) destinations.set(path, null);
  }

  const changes = [];
  const conflicts = [];
  const next = { ...state, edition, assetRoot, files: { ...state.files } };
  for (const [path, from] of destinations) {
    const destination = await projectPath(project, path);
    const old = await projectFile(destination);
    const incoming = from ? await readEditionFile(from, path, state) : null;
    if (incoming) next.files[path] = hash(incoming);
    else delete next.files[path];
    if (old === incoming || (old && incoming && old.equals(incoming))) continue;
    if (old && !await matchesInstalledSource(path, old, state.files[path], installedSources.get(path), state)) {
      conflicts.push(path);
      continue;
    }
    changes.push({ path, destination, old, incoming });
  }
  if (conflicts.length) {
    throw new Error(`Existing files differ from the recorded installation. Move or merge them before switching:\n${conflicts.map(path => `  ${path}`).join('\n')}`);
  }
  for (const removal of await legacyAssetChanges(project, state, scope)) {
    changes.push(removal);
    delete next.files[removal.path];
  }

  console.log(`Switch Zerone ${state.edition} to ${edition}:`);
  for (const { path, old, incoming } of changes) {
    const action = !incoming ? 'Remove' : old ? 'Replace' : 'Add';
    console.log(`  ${action} ${path}`);
  }
  console.log(`  Update ${statePath}`);
  if (!await confirm('Switch editions?')) {
    console.log('Switch cancelled.');
    return;
  }

  await withProjectLock(project, async () => {
    if (!(await projectFile(await projectPath(project, statePath)))?.equals(manifest)) {
      throw new Error('The installation record changed after the preview. Run the command again.');
    }
    for (const { path, old } of changes) {
      const file = await projectFile(await projectPath(project, path));
      if (old ? !file?.equals(old) : file) throw new Error(`${path} changed after the preview. Run the command again.`);
    }
    await backupFiles(project, 'switch-', [
      { path: statePath, old: manifest },
      ...changes.filter(({ old }) => old),
    ]);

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
    console.log(`Switched to Zerone ${edition}: ${changes.length} files changed.`);
  });
}

async function upgradeProject(project) {
  const installed = await readInstallState(project);
  const edition = installed?.edition ?? await legacyEdition(project);
  if (!edition) throw new Error('Install Zerone with zerone init or zerone add before running upgrade.');
  const packageFiles = await Promise.all(['package.json', 'package-lock.json', 'npm-shrinkwrap.json'].map(async path => ({
    path, old: await projectFile(await projectPath(project, path)),
  })));
  const dependency = currentZeroneDependency(JSON.parse(packageFiles[0].old));
  const lock = packageFiles[2].old ?? packageFiles[1].old;
  const currentCommit = lock ? lockedZeroneCommit(JSON.parse(lock)) : null;
  await withLatestZeroneRelease(async release => {
    const installCli = currentCommit !== release.commit || !isPinnedZeroneRelease(dependency.spec, release);
    const upgrade = { ...release, installCli, dependency, packageFiles };
    console.log(installCli
      ? `  Install Zerone CLI ${release.tag} (${release.commit.slice(0, 8)}) and update ${edition}.`
      : `  Zerone CLI already points to ${release.tag}. Checking installed ${edition} files.`);
    await update(project, edition, await editionFiles(edition, release.directory), [], false, upgrade);
  });
}

async function update(project, edition, files, targets, overwrite, upgrade) {
  const stored = await readInstallState(project);
  const installedEdition = stored?.edition ?? await legacyEdition(project);
  if (!installedEdition) throw new Error('Install Zerone in this app with zerone init or zerone add before updating.');
  checkEdition(installedEdition, edition);
  const state = stored ?? { edition, files: {} };
  await checkEditionRenames(files, state);
  const scope = state.components ? await componentFiles(files, componentCatalog(files), state.components) : files;

  const selected = new Set(targets.length ? [] : scope);
  for (const target of targets) {
    const match = files.find(([, path]) => path === target || path === `${sourcePath}/${target}`);
    if (!match) throw new Error(`Zerone ${edition} does not ship ${target}.`);
    if (state.components && !scope.includes(match) && !Object.hasOwn(state.files, match[1])) {
      throw new Error(`${target} is outside this installation. Use zerone add to install its component.`);
    }
    selected.add(match);
  }
  const changes = [];
  let pendingLegacyReferences = false;
  for (const [from, path] of selected) {
    const destination = await projectPath(project, path);
    const old = await projectFile(destination);
    const incoming = await readEditionFile(from, path, state);
    const usesLegacyAssets = old && /\/assets\/(?!zerone\/)/.test(
      /\.(?:tsx|css)$/.test(path) ? old.toString('utf8') : '',
    );
    if (targets.length && state.assetRoot !== assetRoot && usesLegacyAssets) throw new Error(assetMigration);
    if (old?.equals(incoming)) continue;
    const baseline = state.files[path];
    const edited = old && baseline && hash(old) !== baseline;
    if (edited && !overwrite) {
      pendingLegacyReferences ||= Boolean(usesLegacyAssets);
      console.log(`  Skip ${path} (local edits, use --overwrite to include)`);
      continue;
    }
    const status = !old ? 'Add' : edited ? 'Replace local edits' : baseline ? 'Update' : 'Replace (previous version untracked)';
    console.log(`  ${status} ${path}`);
    changes.push({ path, old, incoming });
  }
  const completeAssetMigration = !targets.length && !pendingLegacyReferences;
  if (completeAssetMigration) {
    for (const change of await legacyAssetChanges(project, state, scope)) {
      console.log(`  Remove ${change.path} (moved to ${assetRoot}/)`);
      changes.push(change);
    }
  }
  if (!targets.length && !state.components) {
    const old = await readLegacyDocument(await projectPath(project, legacyDocumentPath));
    if (old && isOriginalLegacyDocument(old, edition)) {
      console.log(`  Remove ${legacyDocumentPath} (replaced by skills/zerone/)`);
      changes.push({ path: legacyDocumentPath, old, incoming: null });
    } else if (old) {
      console.log(`  Keep ${legacyDocumentPath} (differs from the original CLI copy)`);
    }
  }
  const recordAssetRoot = completeAssetMigration && state.assetRoot !== assetRoot;
  if (!changes.length && !recordAssetRoot && !upgrade?.installCli) {
    console.log('No files to update.');
    return;
  }
  if (!await confirm(upgrade ? `Apply Zerone ${upgrade.tag} upgrade?` : 'Apply these updates?')) {
    console.log('Update cancelled.');
    return;
  }

  await withProjectLock(project, async () => {
    const current = await installState(project, edition);
    if (JSON.stringify(current) !== JSON.stringify(state)) {
      throw new Error('The installation record changed after the preview. Run the command again.');
    }
    for (const { path, old } of [...changes, ...(upgrade?.installCli ? upgrade.packageFiles : [])]) {
      const file = await projectFile(await projectPath(project, path));
      if (old ? !file?.equals(old) : file) throw new Error(`${path} changed after the preview. Run the command again.`);
    }

    const replaced = changes.filter(({ old }) => old);
    if (upgrade) {
      const manifest = await projectFile(await projectPath(project, statePath));
      const packageBackups = upgrade.installCli ? upgrade.packageFiles.filter(({ old }) => old) : [];
      await backupFiles(project, 'upgrade-', [...packageBackups, ...replaced, ...(manifest ? [{ path: statePath, old: manifest }] : [])]);
      if (upgrade.installCli) {
        await upgrade.install(project, upgrade.dependency.save);
        const lock = await projectFile(await projectPath(project, 'npm-shrinkwrap.json'))
          ?? await projectFile(await projectPath(project, 'package-lock.json'));
        if (!lock || lockedZeroneCommit(JSON.parse(lock)) !== upgrade.commit) {
          throw new Error('npm did not lock the previewed Zerone commit. Check the npm install and retry before updating source files.');
        }
        console.log(`Installed Zerone CLI ${upgrade.tag}.`);
      }
    } else if (replaced.length) await backupFiles(project, 'update-', replaced);

    let applied = 0;
    let completed = false;
    try {
      for (const { path, old, incoming } of changes) {
        const destination = await projectPath(project, path);
        if (old && !(await projectFile(destination))?.equals(old)) throw new Error(`${path} changed during the update.`);
        if (incoming === null) {
          await unlink(destination);
          delete current.files[path];
        } else if (old) {
          await replaceFile(destination, incoming);
          current.files[path] = hash(incoming);
        } else {
          await mkdir(dirname(destination), { recursive: true });
          await writeFile(destination, incoming, { flag: 'wx' });
          current.files[path] = hash(incoming);
        }
        applied++;
      }
      completed = true;
    } finally {
      if (completed && recordAssetRoot) current.assetRoot = assetRoot;
      if (applied || (completed && recordAssetRoot)) {
        await replaceFile(await projectPath(project, statePath), `${JSON.stringify(current, null, 2)}\n`);
      }
    }
    console.log(`Zerone ${edition}: ${applied} files updated.`);
  });
}

try {
  const { values, positionals, tokens } = parseArgs({
    allowPositionals: true,
    tokens: true,
    options: {
      edition: { type: 'string' }, all: { type: 'boolean' }, overwrite: { type: 'boolean' },
      apply: { type: 'boolean' }, and: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help || !process.argv[2]) {
    console.log(usage);
  } else {
    const [command, ...targets] = positionals;
    const edition = values.edition;
    const init = command === 'init' && !targets.length && !values.all && !values.overwrite;
    const switchTo = command === 'switch' && !targets.length && !values.all && !values.overwrite;
    const updateFiles = command === 'update' && (values.all ? !targets.length : targets.length > 0);
    const upgrade = command === 'upgrade' && !targets.length && !edition && !values.all && !values.overwrite;
    const addComponents = command === 'add' && targets.length > 0 && !values.all && !values.overwrite;
    const list = command === 'list' && !targets.length && !values.all && !values.overwrite;
    const inspect = command === 'status' && !targets.length && !edition && !values.all && !values.overwrite;
    const renameCommand = command === 'token' && targets[0] === 'rename' && !edition && !values.all && !values.overwrite;
    const validEdition = Object.hasOwn(legacyDocumentHashes, edition);
    const renameOptions = values.apply || values.and || values['dry-run'];
    if (!(renameCommand || !renameOptions && (validEdition && (init || switchTo || updateFiles || list) || addComponents && (!edition || validEdition) || inspect || upgrade))) {
      throw new Error(usage);
    }
    const project = process.cwd();
    if (!list && !(await existingFile(join(project, 'package.json')))?.isFile()) {
      throw new Error('Run this command from your React app folder containing package.json.');
    }
    if (renameCommand) {
      if (values.apply && values['dry-run']) throw new Error('Choose either --apply or --dry-run.');
      // Keep --and in its original position between rename pairs.
      const [tokenWord, renameWord, ...input] = tokens.flatMap(token =>
        token.kind === 'positional' ? [token.value] : token.kind === 'option' && token.name === 'and' ? ['--and'] : []);
      if (tokenWord !== 'token' || renameWord !== 'rename') throw new Error('Place --and between token rename pairs.');
      const { batch, explicit } = parseRenamePairs(input);
      await renameProjectTokens(project, batch, !values['dry-run'] && (explicit || values.apply));
    } else if (addComponents) {
      await add(project, edition, [...new Set(targets.map((name) => name.toLowerCase()))]);
    } else if (inspect) {
      await status(project);
    } else if (upgrade) {
      await upgradeProject(project);
    } else {
      const files = await editionFiles(edition);
      if (list) console.log([...componentCatalog(files).keys()].join('\n'));
      if (init) await withProjectLock(project, () => install(project, edition, files));
      if (switchTo) await switchEdition(project, edition, files);
      if (updateFiles) await update(project, edition, files, targets.map(portable), values.overwrite);
    }
  }
} catch (error) {
  console.error(`Zerone: ${error.message}`);
  process.exitCode = 1;
}
