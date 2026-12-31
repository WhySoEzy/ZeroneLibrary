import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const initial = 'v1.1.1';
export function planRelease({ releases, latest, tags, sha, latestSha, root }) {
  if (!releases.length) {
    // A failed API call must never be interpreted as an empty repository.
    if (tags.length || !root || latest) throw Error('First release requires an untagged launch root');
    return initial;
  }
  const match = /^v(\d+)\.(\d+)\.(\d+)$/.exec(latest?.tag_name);
  if (!match || latest.draft || latest.prerelease || latest.body?.includes('<!-- zerone-test:') ||
      !tags.includes(latest.tag_name) || !latestSha) throw Error('Expected a permanent stable release');
  if (latestSha === sha) return null;
  let patch = Number(match[3]);
  const prefix = 'v' + match[1] + '.' + match[2] + '.';
  while (tags.includes(prefix + (++patch))) {}
  return prefix + patch;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GH_REPO, GITHUB_SHA: sha } = process.env;
  const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' }).trim();
  const api = path => JSON.parse(gh('api', 'repos/' + GH_REPO + path));
  if (GH_REPO !== 'WhySoEzy/ZeroneLibrary' ||
      api('').visibility !== 'public') throw Error('Stable publishing disabled');
  const releases = api('/releases?per_page=1');
  const tags = gh('api', '--paginate', 'repos/' + GH_REPO + '/tags?per_page=100', '--jq', '.[].name').split('\n').filter(Boolean);
  const latest = releases.length ? api('/releases/latest') : null;
  const latestSha = latest && api('/commits/' + encodeURIComponent(latest.tag_name)).sha;
  const main = api('/commits/main');
  if (main.sha !== sha) throw Error('Source main changed');
  const tag = planRelease({releases, latest, tags, sha, latestSha, root: main.parents.length === 0});
  const { default: {version} } = await import('../package.json', {with: {type:'json'}});
  if ((tag ?? latest.tag_name) !== 'v' + version) throw Error('Prepare matching package metadata before releasing');
  if (tag) {
    const notes = latest ? ['--generate-notes', '--notes-start-tag', latest.tag_name]
      : ['--notes', 'First official release with React components, design tokens for 2.0 and Lite, the Zerone CLI and the AI agent skill.'];
    gh('release', 'create', tag, process.argv[2], '--target', sha, '--latest', '--title', 'Zerone Library ' + tag, ...notes);
  }
  const published = api('/releases/latest');
  if (published.tag_name !== (tag ?? latest.tag_name) || api('/commits/' + published.tag_name).sha !== sha ||
      !published.assets.some(asset => asset.name === 'zerone-agent-skill.zip' && asset.size > 0)) throw Error('Release verification failed');
}
