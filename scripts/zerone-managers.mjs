import spawn from 'cross-spawn';
import { createInterface } from 'node:readline/promises';
import { readFile, lstat } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export const lockfiles = {
  npm: ['npm-shrinkwrap.json', 'package-lock.json'],
  pnpm: ['pnpm-lock.yaml'],
  yarn: ['yarn.lock'],
  bun: ['bun.lock', 'bun.lockb'],
};
export const runners = { npm: 'npx', pnpm: 'pnpm exec', yarn: 'yarn', bun: 'bun run' };

export function candidates(manifest, files, agent = '') {
  const declared = manifest.packageManager?.split('@')[0];
  if (declared && !Object.hasOwn(lockfiles, declared)) throw Error('Unsupported packageManager: ' + declared);
  const found = Object.keys(lockfiles).filter(pm => lockfiles[pm].some(file => files.includes(file)));
  if (declared && !found.includes(declared)) found.unshift(declared);
  const runner = agent.split('/')[0];
  return found.length ? found : [Object.hasOwn(lockfiles, runner) ? runner : 'npm'];
}

async function metadata(folder, name) {
  const path = join(folder, name);
  const file = await lstat(path).catch(e => { if (e.code !== 'ENOENT') throw e; });
  if (file && !file.isFile()) throw Error('Expected a regular file at ' + path);
  return file;
}

export async function detectManager(project, interactive) {
  const manifest = JSON.parse(await readFile(join(project, 'package.json'), 'utf8').catch(e => {
    if (e.code === 'ENOENT') return '{}';
    throw e;
  }));
  const files = [];
  for (const name of Object.values(lockfiles).flat()) if (await metadata(project, name)) files.push(name);
  const choices = candidates(manifest, files, process.env.npm_config_user_agent);
  if (choices.length === 1) return choices[0];
  const message = 'Conflicting package managers (' + choices.join(', ') + ').';
  if (!interactive || !process.stdin.isTTY || !process.stdout.isTTY || process.env.CI)
    throw Error(message + ' Align packageManager and the project lockfile first.');
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const choice = (await prompt.question(message + ' Type the manager to use or press Enter to cancel: ')).trim();
    if (!choices.includes(choice)) throw Error('Cancelled. No package manager selected.');
    return choice;
  } finally { prompt.close(); }
}

// Never update a shared parent lockfile outside the project backup.
export async function checkWorkspace(project) {
  for (let dir = dirname(project); dir !== dirname(dir); dir = dirname(dir)) {
    if (await metadata(dir, 'pnpm-workspace.yaml')) throw Error('Shared pnpm workspace detected. Install dependencies at the workspace root before retrying.');
    const parent = await readFile(join(dir, 'package.json'), 'utf8').catch(e => {
      if (e.code !== 'ENOENT') throw e;
    });
    if (parent && JSON.parse(parent).workspaces)
      throw Error('Shared workspace detected. Install dependencies at the workspace root before retrying. Automatic upgrades require a standalone project.');
  }
}

// Only accept a resolved reference for the Zerone package, never an arbitrary SHA.
export function resolvedCommit(manager, contents) {
  if (!contents) return null;
  const text = contents.toString();
  const repo = /(?:git\+)?(?:https:\/\/github\.com(?::443)?\/|ssh:\/\/git@github\.com\/|github:|github\.com\/|https:\/\/codeload\.github\.com\/)WhySoEzy\/ZeroneLibrary(?:\.git)?(?:#(?:commit=)?|\/tar\.gz\/|\/)([a-f0-9]{40})(?![a-f0-9])/i;
  const refs = new Set();
  let inPackage = false;
  for (const line of text.split(/\r?\n/)) {
    if (manager === 'pnpm') {
      if (/^\s+['"]?zerone-library-source['"]?:\s*$/.test(line)) { inPackage = true; continue; }
      if (!inPackage || /^\s*specifier:/.test(line)) continue;
      inPackage = false;
      if (!/^\s*version:/.test(line)) continue;
    } else if (manager === 'yarn') {
      if (/^\S/.test(line)) inPackage = /^"?zerone-library-source@/.test(line);
      if (!inPackage || !/^\s*(?:resolution:|resolved )/.test(line)) continue;
    } else if (manager !== 'bun' || !/^\s*"zerone-library-source":\s*\["zerone-library-source@/.test(line)) continue;
    const match = line.match(repo);
    const sha = manager === 'bun' ? line.match(/"([a-f0-9]{40})"\s*\],?\s*$/i)?.[1] : null;
    if (match && (!sha || sha === match[1])) refs.add(match[1].toLowerCase());
  }
  return refs.size === 1 ? [...refs][0] : null;
}

function runManager(project, pm, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(pm, args, {
      cwd: project, windowsHide: true, stdio: ['ignore', process.argv.includes('--json') ? 2 : 'inherit', 'inherit'],
      env: { ...process.env, ...env },
    });
    child.once('error', reject);
    child.once('close', code => code === 0 ? resolve() : reject(Error(pm + ' ' + args[0] + ' failed (exit ' + code + ').')));
  });
}

export async function installManifest(project, pm) {
  if (pm === 'yarn') {
    const lock = await readFile(join(project, 'yarn.lock'), 'utf8').catch(() => '');
    return runManager(project, pm, ['install'], {
      YARN_ENABLE_SCRIPTS: 'false', YARN_ENABLE_IMMUTABLE_INSTALLS: 'false',
      ...(/yarn lockfile v1/.test(lock) ? { YARN_IGNORE_SCRIPTS: 'true' } : {}),
    });
  }
  return runManager(project, pm, ['install', '--ignore-scripts', ...(pm === 'pnpm' ? ['--no-frozen-lockfile'] : [])]);
}
