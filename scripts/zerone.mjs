#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, readFile, readdir, unlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const repository = fileURLToPath(new URL('../', import.meta.url));
const usage = 'Usage: zerone init --edition <2.0|2.0-lite>';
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
  const skillPath = join('skills', 'zerone');
  const skillRoot = join(repository, skillPath);
  const skill = await listFiles(skillRoot);
  if (!skill.includes('SKILL.md') || !skill.includes(join('references', 'setup-and-theming.md'))) {
    throw new Error('The bundled Zerone agent skill is incomplete.');
  }

  const files = [
    ...[...source, 'LUCIDE-LICENSE'].map((name) => [join(editionRoot, name), join(sourcePath, name)]),
    ...['LICENSE', 'THIRD_PARTY_NOTICES.md'].map((name) => [join(repository, name), join(sourcePath, name)]),
    ...(await listFiles(assetsRoot)).map((name) => [join(assetsRoot, name), join(assetsPath, name)]),
    ...skill.map((name) => [join(skillRoot, name), join(skillPath, name)]),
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

  const legacyPath = join(project, sourcePath, 'zerone-library.md');
  if ((await existingFile(legacyPath))?.isFile()) {
    const text = (await readFile(legacyPath, 'utf8')).replace(/\r\n/g, '\n');
    const hash = createHash('sha256').update(text).digest('hex');
    if (hash === legacyDocumentHashes[edition]) {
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
