import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

function verifyRelease({ release, commit, head, mode, version, zipMatches }) {
  const tag = 'v' + version;
  if (
    !head ||
    head !== commit ||
    release.tag_name !== tag ||
    release.draft ||
    release.prerelease
  )
    throw Error('Release tag, commit or visibility mismatch');
  if (!zipMatches) throw Error('Skill ZIP differs from the release checkout');
  const testMarker = (release.body || '').includes('<!-- zerone-test:');
  if (mode !== 'stable' || testMarker) {
    throw Error('Expected a stable release');
  }
}

export function verifyDistribution(candidate) {
  verifyRelease(candidate);
  const { version, registry, integrity } = candidate;

  if (
    !integrity ||
    registry?.name !== '@zeronelibrary/cli' ||
    registry?.version !== version ||
    registry?.dist?.integrity !== integrity
  ) {
    throw Error(
      'Hold Dev sync until the stable npm version and integrity match',
    );
  }
}

// Enable only after configuring this repository and ci.yml as a trusted publisher.
// A retry can verify an existing version but must never attempt to replace it.
export async function publishMissingVersion(
  candidate,
  context,
  lookup,
  publish,
) {
  verifyRelease(candidate);
  if (
    candidate.mode !== 'stable' ||
    !candidate.integrity ||
    context.visibility !== 'public' ||
    context.main !== candidate.head ||
    context.repo !== 'WhySoEzy/ZeroneLibrary' ||
    context.ref !== 'refs/heads/main' ||
    context.event !== 'push' ||
    context.enabled !== 'true'
  )
    throw Error('Trusted npm publication is disabled for this checkout');
  const response = await lookup(candidate.version);
  if (response.status === 404) return publish();
  if (response.status !== 200) throw Error('Could not verify the npm version');
  verifyDistribution({ ...candidate, registry: await response.json() });
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const mode = 'stable';
  const { GH_REPO, GITHUB_SHA: head } = process.env;
  const { version } = JSON.parse(readFileSync('package.json'));
  const api = (path) =>
    JSON.parse(
      execFileSync(
        'gh',
        ['api', 'repos/' + GH_REPO + (path ? '/' + path : '')],
        {
          encoding: 'utf8',
        },
      ),
    );
  const release = api('releases/latest');
  const commit = api('commits/v' + version).sha;
  const downloaded = execFileSync(
    'gh',
    [
      'release',
      'download',
      'v' + version,
      '--pattern',
      'zerone-agent-skill.zip',
      '--output',
      '-',
    ],
    { maxBuffer: 16777216 },
  );
  const candidate = {
    release,
    commit,
    head,
    mode,
    version,
    zipMatches: downloaded.equals(readFileSync(process.argv[2])),
  };
  let registry, integrity;
  if (mode === 'stable') {
    const archive =
      process.env.RUNNER_TEMP + '/zeronelibrary-cli-' + version + '.tgz';
    integrity =
      'sha512-' +
      createHash('sha512').update(readFileSync(archive)).digest('base64');
    if (process.env.ZERONE_NPM_PUBLISH === 'true') {
      await publishMissingVersion(
        { ...candidate, integrity },
        {
          visibility: api('').visibility,
          main: api('commits/main').sha,
          repo: GH_REPO,
          ref: process.env.GITHUB_REF,
          event: process.env.GITHUB_EVENT_NAME,
          enabled: process.env.ZERONE_NPM_PUBLISH,
        },
        (v) =>
          fetch('https://registry.npmjs.org/@zeronelibrary%2fcli/' + v, {
            signal: AbortSignal.timeout(15000),
            redirect: 'error',
          }),
        () =>
          execFileSync(
            'npm',
            [
              'publish',
              archive,
              '--access=public',
              '--provenance',
              '--ignore-scripts',
              '--registry=https://registry.npmjs.org',
            ],
            { stdio: 'inherit' },
          ),
      );
    }
    registry = JSON.parse(
      execFileSync(
        'npm',
        [
          'view',
          '@zeronelibrary/cli@latest',
          '--json',
          '--registry=https://registry.npmjs.org',
        ],
        { encoding: 'utf8' },
      ),
    );
  }
  verifyDistribution({ ...candidate, registry, integrity });
}
