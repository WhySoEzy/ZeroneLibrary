import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import metadata from '../package.json' with { type: 'json' };
import { githubReleaseTarget, lockedZeroneCommit, registryName, zeroneRef } from './zerone-upgrade.mjs';

const day = 86400000;
const stable = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const sha = /^[a-f0-9]{40}$/i;
const registry = metadata.name === registryName;
async function cachePath() {
  const root = join(homedir(), '.zerone', 'cache');
  if (!registry) return join(root, 'github.json');
  // Keep cache hits cheap and never put registry URLs or credentials in filenames.
  const key = createHash('sha256').update(process.cwd()).update('\0' + (process.env.npm_config_registry || ''));
  for (const path of [process.env.npm_config_userconfig || join(homedir(), '.npmrc'), join(process.cwd(), '.npmrc')]) {
    const config = await readFile(path, 'utf8').catch(() => '');
    for (const line of config.split(/\r?\n/)) {
      if (/^\s*(?:@zeronelibrary:)?registry\s*=/i.test(line))
        key.update('\0' + line.replace(/\$\{([^}]+)\}/g, (_, name) => process.env[name] || ''));
    }
  }
  return join(root, 'npm-' + key.digest('hex') + '.json');
}

export function notificationEnabled(env = process.env) {
  return ![env.CI, env.GITHUB_ACTIONS, env.CONTINUOUS_INTEGRATION, env.ZERONE_NO_UPDATE_NOTIFIER,
    env.NO_UPDATE_NOTIFIER, env.npm_config_offline].some(v => v && !/^(false|0)$/i.test(v));
}

export function installedRelease(manifest, lock, knownTag) {
  const deps = { ...manifest.dependencies, ...manifest.devDependencies };
  if (registry) return deps[registryName] ? { tag: 'v' + metadata.version } : null;
  const spec = deps['zerone-library-source'];
  const ref = zeroneRef(spec);
  if (!ref && zeroneRef(spec + '#main') !== 'main') return null;
  const commit = lockedZeroneCommit(lock) ?? (sha.test(ref) ? ref : null);
  const tag = stable.test(ref) ? ref : stable.test(knownTag) ? knownTag : null;
  return { tag, commit };
}

async function latest() {
  if (!registry) {
    const { tag, target } = await githubReleaseTarget(1500);
    return { tag, commit: target === tag ? null : target };
  }
  // npm resolves scoped registries, project/user .npmrc and authentication.
  const cli = process.env.npm_execpath;
  const script = cli && basename(cli).toLowerCase() === 'npm-cli.js' ? cli
    : process.platform === 'win32' ? join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js') : null;
  const args = ['view', registryName + '@latest', 'version', '--json', '--no-update-notifier',
    '--fetch-retries=0', '--fetch-timeout=1500', '--workspaces=false'];
  const { stdout } = await promisify(execFile)(script ? process.execPath : 'npm',
    script ? [script, ...args] : args, { timeout: 3000, windowsHide: true });
  return { tag: 'v' + JSON.parse(stdout) };
}

function valid(info) {
  return typeof info?.tag === 'string' && stable.test(info.tag) &&
    (info.commit == null || (info.tag === 'v1.1.1' && sha.test(info.commit)));
}

// Only release metadata is shared across projects. Never cache a user's installed version.
export async function cachedLatest(file, lookup = latest, now = Date.now()) {
  file ??= await cachePath();
  try {
    const { checked, release } = JSON.parse(await readFile(file, 'utf8'));
    if (Number.isFinite(checked) && now >= checked && now - checked < day &&
        (release === null || valid(release))) return release;
  } catch { /* Missing or corrupt cache. */ }
  let release = null;
  try {
    const info = await lookup();
    if (valid(info)) release = { tag: info.tag, commit: info.commit ?? null };
  } catch { /* Offline, private access unavailable or invalid metadata. */ }
  const temp = file + '.' + process.pid + '.tmp';
  try {
    await mkdir(dirname(file), { recursive: true, mode: 0o700 });
    await writeFile(temp, JSON.stringify({ checked: now, release }), { flag: 'wx', mode: 0o600 });
    await rename(temp, file);
  } catch { await rm(temp, { force: true }).catch(() => {}); }
  return release;
}

export async function clearReleaseCache() {
  try { await rm(await cachePath(), { force: true }); } catch { /* Optional cache. */ }
}

export function compareRelease(current, latest) {
  let available = null;
  if (valid(latest)) {
    if (latest.commit) {
      if (sha.test(current?.commit)) available = current.commit.toLowerCase() !== latest.commit.toLowerCase();
    } else if (stable.test(current?.tag)) {
      const parts = tag => tag.match(stable).slice(1).map(BigInt);
      const installed = parts(current.tag);
      const diff = parts(latest.tag).map((n, i) => n - installed[i]).find(n => n !== 0n);
      available = diff != null && diff > 0n;
    }
  }
  return { current, latest, available };
}

export function noticeLines({ current, latest, available }, runner, status) {
  if (!status && !available) return [];
  const format = item => (item?.tag || 'unknown') + (item?.commit ? ' (' + item.commit.slice(0, 8) + ')' : '');
  const lines = status
    ? ['Latest release: ' + (latest ? format(latest) : 'unavailable'),
       'Update available: ' + (available == null ? 'unknown' : available ? 'Yes' : 'No')]
    : [];
  if (available) lines.push(
    'Zerone update available: ' + format(current) + ' → ' + format(latest),
    'Run ' + runner + ' zerone upgrade to review changes.',
    'Release notes: https://dev.zeronelibrary.space/release-notes/',
  );
  return lines;
}
