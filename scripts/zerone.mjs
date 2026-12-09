#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, mkdtemp, open, readFile, readdir, rename, rmdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { componentCatalog, componentFiles } from './zerone-components.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));
const usage = `Usage:
  zerone init --edition <2.0|2.0-lite>
  zerone add <component> [component ...] [--edition <2.0|2.0-lite>]
  zerone list --edition <2.0|2.0-lite>
  zerone status
  zerone switch --edition <2.0|2.0-lite>
  zerone update <file> [file ...] --edition <2.0|2.0-lite>
  zerone update --all --edition <2.0|2.0-lite>
  Add --overwrite to include locally edited files in the confirmation.`;
const sourcePath = 'src/zerone';
const legacyDocumentPath = `${sourcePath}/zerone-library.md`;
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

async function editionFiles(edition) {
  const editionRoot = join(repository, 'editions', edition);
  const assetsRoot = join(editionRoot, 'public', 'assets');
  const source = (await readdir(editionRoot, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.(?:tsx|css)$/.test(entry.name))
    .map((entry) => entry.name);
  if (!source.includes('zerone-tokens.css') || !source.includes('Button.tsx')) {
    throw new Error(`The bundled Zerone ${edition} source is incomplete.`);
  }

  const assetsPath = join('public', 'assets');
  const skillPath = join('skills', 'zerone');
  const skillRoot = join(repository, skillPath);
  const skill = await listFiles(skillRoot);
  if (!skill.includes('SKILL.md') || !skill.includes(join('references', 'setup-and-theming.md'))) {
    throw new Error('The bundled Zerone agent skill is incomplete.');
  }

  return [
    ...[...source, 'LUCIDE-LICENSE'].map((name) => [join(editionRoot, name), join(sourcePath, name)]),
    ...['LICENSE', 'THIRD_PARTY_NOTICES.md'].map((name) => [join(repository, name), join(sourcePath, name)]),
    ...(await listFiles(assetsRoot)).map((name) => [join(assetsRoot, name), join(assetsPath, name)]),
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

  // Check conflicts before copying any files. Identical files allow safe reruns.
  const pending = [];
  const conflicts = [];
  for (const [from, relativePath] of files) {
    const to = await projectPath(project, relativePath);
    const existing = await existingFile(to);
    const incoming = await readFile(from);
    if (!existing) {
      pending.push([from, to]);
    } else if (!existing.isFile() || !(await readFile(to)).equals(incoming)) {
      conflicts.push(relativePath);
    }
    state.files[relativePath] = hash(incoming);
  }
  if (conflicts.length) {
    throw new Error(`Existing files differ. Move or merge them before retrying:\n${conflicts.map((path) => `  ${path}`).join('\n')}`);
  }

  for (const [from, to] of pending) {
    await mkdir(dirname(to), { recursive: true });
    await copyFile(from, to, constants.COPYFILE_EXCL);
  }

  delete state.components;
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

    const files = await editionFiles(edition);
    const catalog = componentCatalog(files);
    const state = stored ?? { edition, files: {} };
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
      const incoming = await readFile(from);
      if (existing && !existing.equals(incoming)) kept.push(path);
      if (!existing) pending.push([from, to]);
      // Keep recorded local edits. For an existing untracked file, use the shipped hash as a conservative baseline.
      if (!existing || !Object.hasOwn(state.files, path)) state.files[path] = hash(incoming);
    }
    // Record the intended selection before copying so a retry can finish a partial install.
    await replaceFile(await projectPath(project, statePath), `${JSON.stringify(state, null, 2)}\n`);
    for (const [from, to] of pending) {
      await mkdir(dirname(to), { recursive: true });
      await copyFile(from, to, constants.COPYFILE_EXCL);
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

async function switchEdition(project, edition, files) {
  const manifestPath = await projectPath(project, statePath);
  const manifest = await projectFile(manifestPath);
  if (!manifest) throw new Error('Install Zerone with zerone init or zerone add before using switch.');
  const state = parseInstallState(manifest);
  if (state.edition === edition) {
    console.log(`This app already uses Zerone ${edition}.`);
    return;
  }

  const scope = state.components ? await componentFiles(files, componentCatalog(files), state.components) : files;
  const destinations = new Map(scope.map(([from, path]) => [path, from]));
  for (const [, path] of await editionFiles(state.edition)) {
    if (Object.hasOwn(state.files, path) && !destinations.has(path)) destinations.set(path, null);
  }

  const changes = [];
  const conflicts = [];
  const next = { ...state, edition, files: { ...state.files } };
  for (const [path, from] of destinations) {
    const destination = await projectPath(project, path);
    const old = await projectFile(destination);
    const incoming = from ? await readFile(from) : null;
    if (incoming) next.files[path] = hash(incoming);
    else delete next.files[path];
    if (old === incoming || (old && incoming && old.equals(incoming))) continue;
    if (old && state.files[path] !== hash(old)) {
      conflicts.push(path);
      continue;
    }
    changes.push({ path, destination, from, old, incoming });
  }
  if (conflicts.length) {
    throw new Error(`Existing files differ from the recorded installation. Move or merge them before switching:\n${conflicts.map(path => `  ${path}`).join('\n')}`);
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
        const { path, destination, old, from, incoming } = change;
        const file = await projectFile(await projectPath(project, path));
        if (old ? !file?.equals(old) : file) throw new Error(`${path} changed during the switch.`);
        if (!incoming) await unlink(destination);
        else if (old) await replaceFile(destination, incoming);
        else {
          await mkdir(dirname(destination), { recursive: true });
          await copyFile(from, destination, constants.COPYFILE_EXCL);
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

async function update(project, edition, files, targets, overwrite) {
  const stored = await readInstallState(project);
  const installedEdition = stored?.edition ?? await legacyEdition(project);
  if (!installedEdition) throw new Error('Install Zerone in this app with zerone init or zerone add before updating.');
  checkEdition(installedEdition, edition);
  const state = stored ?? { edition, files: {} };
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
  for (const [from, path] of selected) {
    const destination = await projectPath(project, path);
    const old = await projectFile(destination);
    const incoming = await readFile(from);
    if (old?.equals(incoming)) continue;
    const baseline = state.files[path];
    const edited = old && baseline && hash(old) !== baseline;
    if (edited && !overwrite) {
      console.log(`  Skip ${path} (local edits, use --overwrite to include)`);
      continue;
    }
    const status = !old ? 'Add' : edited ? 'Replace local edits' : baseline ? 'Update' : 'Replace (previous version untracked)';
    console.log(`  ${status} ${path}`);
    changes.push({ path, from, old, incoming });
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
  if (!changes.length) {
    console.log('No files to update.');
    return;
  }
  if (!await confirm('Apply these updates?')) {
    console.log('Update cancelled.');
    return;
  }

  await withProjectLock(project, async () => {
    const current = await installState(project, edition);
    for (const { path, old } of changes) {
      const file = await projectFile(await projectPath(project, path));
      if (old ? !file?.equals(old) : file) throw new Error(`${path} changed after the preview. Run the command again.`);
    }

    const replaced = changes.filter(({ old }) => old);
    if (replaced.length) await backupFiles(project, 'update-', replaced);

    let applied = 0;
    try {
      for (const { path, old, from, incoming } of changes) {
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
          await copyFile(from, destination, constants.COPYFILE_EXCL);
          current.files[path] = hash(incoming);
        }
        applied++;
      }
    } finally {
      if (applied) await replaceFile(await projectPath(project, statePath), `${JSON.stringify(current, null, 2)}\n`);
    }
    console.log(`Zerone ${edition}: ${applied} files updated.`);
  });
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { edition: { type: 'string' }, all: { type: 'boolean' }, overwrite: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
  });
  if (values.help || !process.argv[2]) {
    console.log(usage);
  } else {
    const [command, ...targets] = positionals;
    const edition = values.edition;
    const init = command === 'init' && !targets.length && !values.all && !values.overwrite;
    const switchTo = command === 'switch' && !targets.length && !values.all && !values.overwrite;
    const upgrade = command === 'update' && (values.all ? !targets.length : targets.length > 0);
    const addComponents = command === 'add' && targets.length > 0 && !values.all && !values.overwrite;
    const list = command === 'list' && !targets.length && !values.all && !values.overwrite;
    const inspect = command === 'status' && !targets.length && !edition && !values.all && !values.overwrite;
    const validEdition = Object.hasOwn(legacyDocumentHashes, edition);
    if (!(validEdition && (init || switchTo || upgrade || list) || addComponents && (!edition || validEdition) || inspect)) {
      throw new Error(usage);
    }
    const project = process.cwd();
    if (!list && !(await existingFile(join(project, 'package.json')))?.isFile()) {
      throw new Error('Run this command from your React app folder containing package.json.');
    }
    if (addComponents) {
      await add(project, edition, [...new Set(targets.map((name) => name.toLowerCase()))]);
    } else if (inspect) {
      await status(project);
    } else {
      const files = await editionFiles(edition);
      if (list) console.log([...componentCatalog(files).keys()].join('\n'));
      if (init) await withProjectLock(project, () => install(project, edition, files));
      if (switchTo) await switchEdition(project, edition, files);
      if (upgrade) await update(project, edition, files, targets.map(portable), values.overwrite);
    }
  }
} catch (error) {
  console.error(`Zerone: ${error.message}`);
  process.exitCode = 1;
}
