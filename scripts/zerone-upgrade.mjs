import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';

import metadata from '../package.json' with { type: 'json' };
export const registryName = '@zeronelibrary/cli';
const registryBuild = metadata.name === registryName;
const packageName = 'zerone-library-source';
const repo = 'WhySoEzy/ZeroneLibrary';
const github = 'https://github.com';
const repositoryApi = `https://api.github.com/repos/${repo}`;
const repositorySpec = `git+${github}/${repo}.git`;
const stableTag = /^v?\d+\.\d+\.\d+$/;
const commitSha = /^[a-f0-9]{40}$/i;
const releaseSources = [repositorySpec, `github:${repo}`, `git+ssh://git@github.com/${repo}.git`, repo].map(source => source.toLowerCase());

async function latestRelease(timeout) {
  const response = await fetch(`${github}/${repo}/releases/latest`, {
    redirect: 'manual',
    headers: { 'user-agent': 'zerone-cli' },
    signal: AbortSignal.timeout(timeout),
  }).catch(error => { throw new Error(`Could not reach GitHub Releases: ${error.message}`); });
  if (response.status < 300 || response.status >= 400) {
    throw new Error(`Could not read the latest Zerone release (GitHub HTTP ${response.status}).`);
  }
  const release = new URL(response.headers.get('location') ?? '', github);
  const prefix = `/${repo}/releases/tag/`;
  const tag = release.pathname.startsWith(prefix) ? release.pathname.slice(prefix.length) : '';
  if (release.origin !== github || !stableTag.test(tag)) {
    throw new Error('GitHub did not return a stable Zerone release tag.');
  }
  return { tag };
}

export async function githubReleaseTarget(timeout = 15000) {
  const { tag } = await latestRelease(timeout);
  return { tag, target: tag };
}

export function currentZeroneDependency(manifest) {
  const scopedDev = manifest.devDependencies?.[registryName];
  const scoped = scopedDev ?? manifest.dependencies?.[registryName];
  if (scoped) {
    if (manifest.devDependencies?.[packageName] || manifest.dependencies?.[packageName]) throw Error('Remove the old zerone-library-source dependency before upgrading.');
    if (!registryBuild || !/^[~^]?\d+\.\d+\.\d+$|^latest$/.test(scoped)) throw Error('Use the installed @zeronelibrary/cli registry dependency to upgrade.');
    return { registry: true, spec: scoped, save: scopedDev ? '--save-dev' : '--save-prod' };
  }
  if (registryBuild) throw Error('Install @zeronelibrary/cli in this project first.');
  const dev = manifest.devDependencies?.[packageName];
  const production = manifest.dependencies?.[packageName];
  if (!dev && !production) throw new Error('Install Zerone CLI as a project dependency before running upgrade.');
  return { spec: dev ?? production, save: dev ? '--save-dev' : '--save-prod' };
}

export function lockedZeroneCommit(lockfile) {
  if (typeof lockfile === 'string' && commitSha.test(lockfile)) return lockfile;
  const url = lockfile?.packages?.[`node_modules/${packageName}`]?.resolved ?? '';
  const match = typeof url === 'string' && url.match(/^git\+(?:https:\/\/github\.com\/|ssh:\/\/git@github\.com\/)WhySoEzy\/ZeroneLibrary(?:\.git)?#([a-f0-9]{40})$/i);
  return match ? match[1].toLowerCase() : null;
}

export function isPinnedZeroneRelease(spec, { tag, commit }) {
  const ref = zeroneRef(spec);
  return ref === tag || ref === commit;
}

export function zeroneRef(spec) {
  if (typeof spec !== 'string') return '';
  const [remote, ref = ''] = spec.replace(/^https:/, 'git+https:').replace('github.com:443/', 'github.com/').split('#');
  const pin = ref.replace(/^(commit|tag)=/, '');
  return releaseSources.includes(remote.toLowerCase()) ? pin : '';
}

async function stableReleaseForCommit(commit) {
  const options = {
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'zerone-cli' },
    signal: AbortSignal.timeout(3000),
  };
  try {
    for (let page = 1; ; page++) {
      const response = await fetch(`${repositoryApi}/tags?per_page=100&page=${page}`, options);
      if (!response.ok) return null;
      const tags = await response.json();
      for (const tag of tags) {
        if (!stableTag.test(tag.name) || tag.commit?.sha !== commit) continue;
        const release = await fetch(`${repositoryApi}/releases/tags/${tag.name}`, options);
        if (!release.ok) continue;
        const { draft, prerelease, tag_name: releaseTag } = await release.json();
        if (releaseTag === tag.name && draft === false && prerelease === false) return releaseTag;
      }
      if (!response.headers.get('link')?.includes('rel="next"')) return null;
    }
  } catch {
    return null;
  }
}

export async function describeZeroneRelease(manifest, lockfile, recorded, online = true) {
  if (registryBuild) return 'v' + metadata.version;
  const lockedProject = lockfile?.packages?.[''];
  const ref = zeroneRef(lockedProject?.devDependencies?.[packageName] ?? lockedProject?.dependencies?.[packageName]
    ?? manifest.devDependencies?.[packageName] ?? manifest.dependencies?.[packageName]);
  const commit = lockedZeroneCommit(lockfile) ?? (commitSha.test(ref) ? ref.toLowerCase() : null);
  if (stableTag.test(ref)) return ref;
  if (recorded && commit === recorded.commit && stableTag.test(recorded.tag)) return recorded.tag;
  if (!commit) return 'unknown';
  return (online ? await stableReleaseForCommit(commit) : null) ?? `unknown (commit ${commit.slice(0, 8)})`;
}

export async function npmInstall(project, spec, save, exact = false) {
  const npmCli = process.env.npm_execpath;
  const bundledNpm = join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
  const script = npmCli && basename(npmCli).toLowerCase() === 'npm-cli.js'
    ? npmCli : process.platform === 'win32' ? bundledNpm : null;
  if (script) await access(script).catch(() => { throw new Error('Could not find npm. Run upgrade with npx from an npm installation.'); });
  const args = ['install', save, ...(exact ? ['--save-exact'] : []), '--package-lock', '--workspaces=false', '--ignore-scripts', '--no-audit', '--no-fund', spec];
  await new Promise((resolve, reject) => {
    const child = spawn(script ? process.execPath : 'npm', script ? [script, ...args] : args, {
      cwd: project, stdio: ['ignore', process.argv.includes('--json') ? 2 : 'inherit', 'inherit'], windowsHide: true,
    });
    child.once('error', reject);
    child.once('close', code => code === 0 ? resolve() : reject(new Error(`npm could not install the selected Zerone release (exit ${code}).`)));
  });
}

// npm installs the release outside the app. Keep project registry precedence
// without copying credentials or replacing the user's npm configuration.
async function stageProjectRegistries(stage) {
  const config = await readFile(join(process.cwd(), '.npmrc'), 'utf8').catch(error => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });
  const registries = config.split(/\r?\n/).filter(line => /^\s*(?:@[^\s:=]+:)?registry\s*=/i.test(line));
  if (registries.length) {
    await writeFile(join(stage, '.npmrc'), registries.join('\n') + '\n', { mode: 0o600 });
  }
}

export async function withLatestZeroneRelease(run, manager = 'npm') {
  if (registryBuild) {
    const stage = await mkdtemp(join(tmpdir(), 'zerone-registry-'));
    try {
      await writeFile(join(stage, 'package.json'), '{"private":true}');
      await stageProjectRegistries(stage);
      await npmInstall(stage, registryName + '@latest', '--save-dev', true);
      const directory = join(stage, 'node_modules', registryName);
      const pkg = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'));
      if (pkg.name !== registryName || !/^\d+\.\d+\.\d+$/.test(pkg.version)) throw Error('Invalid Zerone registry release.');
      const current = metadata.version.split('.').map(Number);
      const next = pkg.version.split('.').map(Number);
      const change = next.findIndex((n, i) => n !== current[i]);
      if (change >= 0 && next[change] < current[change]) throw Error('Registry latest is older than the installed CLI.');
      return await run({ registry: true, tag: 'v' + pkg.version, spec: pkg.version, directory });
    } finally {
      await rm(stage, {recursive: true, force: true});
    }
  }
  const { tag, target } = await githubReleaseTarget();
  if (!process.argv.includes('--json')) console.log(`Checking Zerone release ${tag}…`);
  const staging = await mkdtemp(join(tmpdir(), 'zerone-upgrade-'));
  try {
    // A temporary Git checkout avoids requiring npm or changing a consumer lockfile for previews.
    if (manager !== 'npm') {
      const git = args => promisify(execFile)('git', args, {
        cwd: staging, windowsHide: true, timeout: 90000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      });
      await git(['clone', '--quiet', '--depth=1', '--branch', tag, '--single-branch', github + '/' + repo + '.git', '.']);
      const commit = (await git(['rev-parse', 'HEAD'])).stdout.trim();
      if (!commitSha.test(commit) || (target !== tag && commit !== target)) throw Error('Release commit mismatch. Retry shortly.');
      await access(join(staging, 'scripts/zerone-upgrade.mjs'));
      const spec = manager === 'yarn' ? github + '/' + repo + '.git#' + commit
        : (manager === 'bun' ? repositorySpec.replace('github.com/', 'github.com:443/') : repositorySpec) + '#' + commit;
      return await run({ tag, commit, directory: staging, spec });
    }
    await writeFile(join(staging, 'package.json'), '{"name":"zerone-upgrade-staging","private":true}\n');
    await npmInstall(staging, `${repositorySpec}#${target}`, '--save-dev');
    const lockfile = JSON.parse(await readFile(join(staging, 'package-lock.json'), 'utf8'));
    const commit = lockedZeroneCommit(lockfile);
    if (!commit || (target !== tag && commit !== target)) throw new Error(`Could not verify the Git commit for Zerone release ${tag}.`);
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
