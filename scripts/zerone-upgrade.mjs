import { spawn } from 'node:child_process';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';

const packageName = 'zerone-library-source';
const repo = 'WhySoEzy/ZeroneLibrary';
const github = 'https://github.com';
const repositorySpec = `git+${github}/${repo}.git`;

async function latestRelease() {
  const response = await fetch(`${github}/${repo}/releases/latest`, {
    redirect: 'manual',
    headers: { 'user-agent': 'zerone-cli' },
    signal: AbortSignal.timeout(15000),
  }).catch(error => { throw new Error(`Could not reach GitHub Releases: ${error.message}`); });
  if (response.status < 300 || response.status >= 400) {
    throw new Error(`Could not read the latest Zerone release (GitHub HTTP ${response.status}).`);
  }
  const release = new URL(response.headers.get('location') ?? '', github);
  const prefix = `/${repo}/releases/tag/`;
  const tag = release.pathname.startsWith(prefix) ? release.pathname.slice(prefix.length) : '';
  if (release.origin !== github || !/^v?\d+\.\d+\.\d+$/.test(tag)) {
    throw new Error('GitHub did not return a stable Zerone release tag.');
  }
  return tag;
}

export function currentZeroneDependency(manifest) {
  const dev = manifest.devDependencies?.[packageName];
  const production = manifest.dependencies?.[packageName];
  if (!dev && !production) throw new Error('Install Zerone CLI as a project dependency before running upgrade.');
  return { spec: dev ?? production, save: dev ? '--save-dev' : '--save-prod' };
}

export function lockedZeroneCommit(lockfile) {
  const url = lockfile?.packages?.[`node_modules/${packageName}`]?.resolved ?? '';
  const match = typeof url === 'string' && url.match(/^git\+(?:https:\/\/github\.com\/|ssh:\/\/git@github\.com\/)WhySoEzy\/ZeroneLibrary(?:\.git)?#([a-f0-9]{40})$/i);
  return match ? match[1].toLowerCase() : null;
}

export function isPinnedZeroneRelease(spec, { tag, commit }) {
  if (typeof spec !== 'string') return false;
  const [remote, ref] = spec.split('#');
  const sources = [repositorySpec, `github:${repo}`, `git+ssh://git@github.com/${repo}.git`];
  return sources.some(source => source.toLowerCase() === remote.toLowerCase()) && (ref === tag || ref === commit);
}

async function npmInstall(project, spec, save) {
  const npmCli = process.env.npm_execpath;
  const bundledNpm = join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
  const script = npmCli && basename(npmCli).toLowerCase() === 'npm-cli.js'
    ? npmCli : process.platform === 'win32' ? bundledNpm : null;
  if (script) await access(script).catch(() => { throw new Error('Could not find npm. Run upgrade with npx from an npm installation.'); });
  const args = ['install', save, '--package-lock', '--workspaces=false', '--ignore-scripts', '--no-audit', '--no-fund', spec];
  await new Promise((resolve, reject) => {
    const child = spawn(script ? process.execPath : 'npm', script ? [script, ...args] : args, {
      cwd: project, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true,
    });
    child.once('error', reject);
    child.once('close', code => code === 0 ? resolve() : reject(new Error(`npm could not install the selected Zerone release (exit ${code}).`)));
  });
}

export async function withLatestZeroneRelease(run) {
  const tag = await latestRelease();
  console.log(`Checking Zerone release ${tag}…`);
  const staging = await mkdtemp(join(tmpdir(), 'zerone-upgrade-'));
  try {
    await writeFile(join(staging, 'package.json'), '{"name":"zerone-upgrade-staging","private":true}\n');
    await npmInstall(staging, `${repositorySpec}#${tag}`, '--save-dev');
    const lockfile = JSON.parse(await readFile(join(staging, 'package-lock.json'), 'utf8'));
    const commit = lockedZeroneCommit(lockfile);
    if (!commit) throw new Error(`Could not verify the Git commit for Zerone release ${tag}.`);
    const directory = join(staging, 'node_modules', packageName);
    await access(join(directory, 'scripts/zerone-upgrade.mjs')).catch(() => {
      throw new Error(`Zerone release ${tag} predates the upgrade command. Wait for a compatible stable release.`);
    });
    const installSpec = `${repositorySpec}#${commit}`;
    await run({ tag, commit, directory, install: (project, save) => npmInstall(project, installSpec, save) });
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
