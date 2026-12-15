import { spawn } from 'node:child_process';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';

const packageName = 'zerone-library-source';
const repo = 'WhySoEzy/ZeroneLibrary';
const github = 'https://github.com';
const repositoryApi = `https://api.github.com/repos/${repo}`;
const repositorySpec = `git+${github}/${repo}.git`;
const stableTag = /^v?\d+\.\d+\.\d+$/;
const commitSha = /^[a-f0-9]{40}$/i;
const releaseSources = [repositorySpec, `github:${repo}`, `git+ssh://git@github.com/${repo}.git`, repo].map(source => source.toLowerCase());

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
  if (release.origin !== github || !stableTag.test(tag)) {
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
  const ref = zeroneRef(spec);
  return ref === tag || ref === commit;
}

function zeroneRef(spec) {
  if (typeof spec !== 'string') return '';
  const [remote, ref = ''] = spec.split('#');
  return releaseSources.includes(remote.toLowerCase()) ? ref : '';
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

export async function describeZeroneRelease(manifest, lockfile, recorded) {
  const lockedProject = lockfile?.packages?.[''];
  const ref = zeroneRef(lockedProject?.devDependencies?.[packageName] ?? lockedProject?.dependencies?.[packageName]
    ?? manifest.devDependencies?.[packageName] ?? manifest.dependencies?.[packageName]);
  const commit = lockedZeroneCommit(lockfile) ?? (commitSha.test(ref) ? ref.toLowerCase() : null);
  if (stableTag.test(ref)) return ref;
  if (recorded && commit === recorded.commit && stableTag.test(recorded.tag)) return recorded.tag;
  if (!commit) return 'unknown';
  return await stableReleaseForCommit(commit) ?? `unknown (commit ${commit.slice(0, 8)})`;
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
