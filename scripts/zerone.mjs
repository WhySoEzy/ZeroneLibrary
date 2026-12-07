#!/usr/bin/env node
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const repository = fileURLToPath(new URL('../', import.meta.url));
const usage = 'Usage: zerone init --edition <2.0|2.0-lite>';

async function assetFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const location = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await assetFiles(location)).map((path) => join(entry.name, path)));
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

async function install(edition) {
  const project = process.cwd();
  if (!(await existingFile(join(project, 'package.json')))?.isFile()) {
    throw new Error('Run this command from your React app folder containing package.json.');
  }

  const editionRoot = join(repository, 'editions', edition);
  const assetsRoot = join(editionRoot, 'public', 'assets');
  const source = (await readdir(editionRoot, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.(?:tsx|css)$/.test(entry.name))
    .map((entry) => entry.name);
  if (!source.includes('zerone-tokens.css') || !source.includes('Button.tsx')) {
    throw new Error(`The bundled Zerone ${edition} source is incomplete.`);
  }

  const sourcePath = join('src', 'zerone');
  const assetsPath = join('public', 'assets');
  const files = [
    ...[...source, 'zerone-library.md', 'LUCIDE-LICENSE'].map((name) => [join(editionRoot, name), join(sourcePath, name)]),
    ...['LICENSE', 'THIRD_PARTY_NOTICES.md'].map((name) => [join(repository, name), join(sourcePath, name)]),
    ...(await assetFiles(assetsRoot)).map((name) => [join(assetsRoot, name), join(assetsPath, name)]),
  ];

  // Check conflicts before copying any files. Identical files allow safe reruns.
  const pending = [];
  const conflicts = [];
  for (const [from, relativePath] of files) {
    const to = join(project, relativePath);
    const existing = await existingFile(to);
    if (!existing) {
      pending.push([from, to]);
    } else if (!existing.isFile() || !(await readFile(to)).equals(await readFile(from))) {
      conflicts.push(relativePath);
    }
  }
  if (conflicts.length) {
    throw new Error(`Existing files differ. Move or merge them before retrying:\n${conflicts.map((path) => `  ${path}`).join('\n')}`);
  }

  for (const [from, to] of pending) {
    await mkdir(dirname(to), { recursive: true });
    await copyFile(from, to, constants.COPYFILE_EXCL);
  }

  console.log(`Zerone ${edition}: ${pending.length} files copied, ${files.length - pending.length} already present.`);
  console.log('Import src/zerone/zerone-tokens.css once in your app, then import components from src/zerone.');
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { edition: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
  });
  if (values.help || !process.argv[2]) {
    console.log(usage);
  } else {
    if (positionals.length !== 1 || positionals[0] !== 'init' || !['2.0', '2.0-lite'].includes(values.edition)) {
      throw new Error(usage);
    }
    await install(values.edition);
  }
} catch (error) {
  console.error(`Zerone: ${error.message}`);
  process.exitCode = 1;
}
