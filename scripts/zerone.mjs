#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, mkdtemp, open, readFile, readdir, rename, rmdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const repository = fileURLToPath(new URL('../', import.meta.url));
const usage = `Usage:
  zerone init --edition <2.0|2.0-lite>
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

async function installState(project, edition) {
  const path = await projectPath(project, statePath);
  const stored = await projectFile(path);
  if (stored) {
    const state = JSON.parse(stored);
    if (state.edition !== edition) throw new Error(`This app uses Zerone ${state.edition}. Choose the same edition.`);
    if (!state.files || typeof state.files !== 'object') throw new Error(`Invalid ${statePath}.`);
    return state;
  }
  return { edition, files: {} };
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

async function confirmUpdate() {
  const prompt = createInterface({ input: process.stdin });
  try {
    process.stdout.write('Apply these updates? [y/N] ');
    for await (const answer of prompt) return /^y(es)?$/i.test(answer.trim());
    return false;
  } finally {
    prompt.close();
  }
}

async function update(project, edition, files, targets, overwrite) {
  const state = await installState(project, edition);
  const tokens = await projectFile(await projectPath(project, `${sourcePath}/zerone-tokens.css`));
  if (!tokens) throw new Error('Install Zerone in this app with zerone init before updating.');
  if (!(await existingFile(join(project, statePath)))) {
    const installedEdition = /^\s*--component-[\w-]+\s*:/m.test(tokens.toString()) ? '2.0' : '2.0-lite';
    if (installedEdition !== edition) throw new Error(`This app appears to use Zerone ${installedEdition}. Choose the same edition.`);
  }

  const selected = new Set(targets.length ? [] : files);
  for (const target of targets) {
    const match = files.find(([, path]) => path === target || path === `${sourcePath}/${target}`);
    if (!match) throw new Error(`Zerone ${edition} does not ship ${target}.`);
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
  if (!targets.length) {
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
  if (!await confirmUpdate()) {
    console.log('Update cancelled.');
    return;
  }

  await withProjectLock(project, async () => {
    const current = await installState(project, edition);
    for (const { path, old } of changes) {
      const file = await projectFile(await projectPath(project, path));
      if (old ? !file?.equals(old) : file) throw new Error(`${path} changed after the preview. Run the command again.`);
    }

    if (changes.some(({ old }) => old)) {
      const backups = await projectPath(project, '.zerone/backups');
      await mkdir(backups, { recursive: true });
      const backup = await mkdtemp(join(backups, 'update-'));
      for (const { path, old } of changes.filter(({ old }) => old)) {
        const file = join(backup, path);
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, old, { flag: 'wx' });
      }
      console.log(`Backup saved to ${portable(relative(project, backup))}/`);
    }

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
    const upgrade = command === 'update' && (values.all ? !targets.length : targets.length > 0);
    if ((!init && !upgrade) || !Object.hasOwn(legacyDocumentHashes, edition)) throw new Error(usage);
    const project = process.cwd();
    if (!(await existingFile(join(project, 'package.json')))?.isFile()) {
      throw new Error('Run this command from your React app folder containing package.json.');
    }
    const files = await editionFiles(edition);
    if (init) await withProjectLock(project, () => install(project, edition, files));
    else await update(project, edition, files, targets.map(portable), values.overwrite);
  }
} catch (error) {
  console.error(`Zerone: ${error.message}`);
  process.exitCode = 1;
}
