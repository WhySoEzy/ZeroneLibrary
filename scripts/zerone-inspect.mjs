import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { createRequire } from 'node:module';
import { join, posix, resolve } from 'node:path';
import metadata from '../package.json' with { type: 'json' };
import baseline from './zerone-skill-baseline.json' with { type: 'json' };
import { runners } from './zerone-managers.mjs';
import catalog from './component-info.json' with { type: 'json' };
import { tokenSheet } from './zerone-prune.mjs';

export function discover(names, { search = '', category }, requested) {
  const term = search.toLowerCase();
  const components = names.map((name) => ({ name, ...catalog[name] }));
  if (requested) {
    const item = components.find(
      (x) => x.name === requested || x.symbol?.toLowerCase() === requested.toLowerCase(),
    );
    if (!item) throw Error('Unknown component ' + requested + '. Run zerone list.');
    return item;
  }
  return components
    .filter(
      (c) =>
        (!category || c.category === category.toLowerCase()) &&
        [
          c.name,
          c.category,
          c.symbol,
          c.category === 'forms' ? 'input field' : null,
          c.name === 'sidebar' ? 'menu dashboard' : null,
        ].some((x) => x?.toLowerCase().includes(term)),
    )
    .map(({ name, category }) => ({ name, category }));
}
export function tokenInventory(css, groups, { search = '', group }) {
  const sheet = tokenSheet(css);
  const path = (group ?? '').toLowerCase().replace(/^--/, '').replaceAll('/', '-');
  const query = search.toLowerCase();
  const data = [];
  const counts = new Map();
  for (const [name, entries] of sheet.byName) {
    const parts = name.slice(2).split('-');
    const key = parts.slice(0, Math.min(2, Math.max(1, parts.length - 1))).join('/');
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (
      groups ||
      (path && name !== '--' + path && !name.startsWith('--' + path + '-')) ||
      !name.includes(query.replaceAll('/', '-'))
    )
      continue;
    data.push({
      name,
      group: key,
      values: entries.map(({ block, value }) => ({ selector: block.selectors.join(' '), value })),
    });
  }
  return groups
    ? [...counts].filter(([key]) => key.includes(query)).map(([name, count]) => ({ name, count }))
    : data;
}
export function sourceInfo(manifest, repository, release) {
  const spec =
    manifest.devDependencies?.['@zeronelibrary/cli'] ??
    manifest.dependencies?.['@zeronelibrary/cli'] ??
    manifest.devDependencies?.['zerone-library-source'] ??
    manifest.dependencies?.['zerone-library-source'] ??
    '';
  if (!/^(file:|link:|\.\.?[\\/])/.test(spec))
    return { type: release.startsWith('v') ? 'release' : 'unknown', release };
  const source = { type: 'local', path: resolve(repository) };
  if (existsSync(join(repository, '.git'))) {
    const git = (...args) =>
      execFileSync('git', ['--no-optional-locks', '-C', repository, ...args], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 3000,
      }).trim();
    try {
      source.commit = git('rev-parse', 'HEAD');
      source.modified = !!git('status', '--porcelain');
    } catch {
      /* Git metadata is optional. */
    }
  }
  return source;
}
// Compare only installed versions. No registry query is needed for these checks.
function version(value) {
  return typeof value === 'string' && /^v?\d+\.\d+\.\d+$/.test(value) ? value.replace(/^v/, '') : null;
}
function relation(v) {
  if (!v || !version(metadata.version)) return 'unknown';
  const cli = metadata.version.split('.').map(Number);
  for (const [index, part] of v.split('.').entries()) {
    if (Number(part) !== cli[index]) return Number(part) < cli[index] ? 'older' : 'newer';
  }
  return 'current';
}
const sourceVersion = (state) => version(state?.sourceVersion) ?? version(state?.release?.tag);
const runner = (manager) => (Object.hasOwn(runners, manager) ? runners[manager] : runners.npm) + ' zerone';

async function standaloneRecord(project, id) {
  if (id !== 'agents' && id !== 'claude') return;
  try {
    return JSON.parse(await readFile(join(project, '.zerone', 'skill-' + id + '.json'), 'utf8'));
  } catch {
    // Manual installs and unreadable records cannot prove a local edit.
    return undefined;
  }
}

export async function skills(project, files, state) {
  const results = [];
  const digest = (data) => createHash('sha256').update(data).digest('hex');
  const normalized = (data) => digest(data.toString().replaceAll('\r\n', '\n'));
  const expected = await Promise.all(
    files.map(async ([from, name]) => [name, normalized(await readFile(from))]),
  );
  for (const [id, root] of [
    ['project', 'skills/zerone-library'],
    ['agents', '.agents/skills/zerone-library'],
    ['claude', '.claude/skills/zerone-library'],
    ['codex', join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'skills', 'zerone-library')],
  ]) {
    const folder = id === 'codex' ? root : join(project, root);
    const standalone = await standaloneRecord(project, id);
    const tracked = id !== 'codex' && !!state?.files?.[root + '/SKILL.md'];
    if (!existsSync(folder) && !standalone && !tracked) continue;
    const details = [];
    const recorded = id === 'project' ? sourceVersion(state) : version(standalone?.version);
    for (const [name, hash] of expected) {
      if (id === 'project' && (name === 'LICENSE' || name.startsWith('assets/'))) continue;
      let old;
      try {
        old = await readFile(join(folder, name));
      } catch (error) {
        details.push({ file: name, reason: error.code === 'ENOENT' ? 'missing' : 'unknown' });
        continue;
      }
      const actual = normalized(old);
      if (actual === hash) continue;
      // Project tracking uses byte hashes. Standalone records normalize line endings.
      // Upgrades may have updated the project record after the standalone install.
      const projectHash = id !== 'codex' && state?.files?.[root + '/' + name];
      const separateHash = standalone?.files?.[name];
      const projectMatches = projectHash === digest(old);
      const matchesRecord = projectMatches || separateHash === actual;
      const knownOld = baseline.legacy[name]?.includes(actual);
      const origin = projectMatches ? sourceVersion(state) : recorded;
      let reason = 'unknown';
      if (!matchesRecord && (projectHash || separateHash)) reason = 'edited';
      else if (matchesRecord && relation(origin) === 'newer') reason = 'newer';
      else if (knownOld || (matchesRecord && relation(origin) === 'older')) reason = 'older';
      details.push({ file: name, reason });
    }
    const status =
      ['edited', 'missing', 'unknown', 'newer', 'older'].find((reason) =>
        details.some((d) => d.reason === reason),
      ) ?? 'current';
    results.push({
      id,
      compatible: !details.length,
      different: details.map((d) => d.file),
      version: details.length ? recorded : metadata.version,
      status,
      details,
    });
  }
  return results;
}

function skillMessage(skill, manager) {
  const cli = runner(manager);
  const target = skill.id === 'claude' ? ' claude' : '';
  const refresh = skill.id === 'project' ? cli + ' update --all --dry-run' : cli + ' skill update' + target;
  const prefix = 'Skill ' + skill.id + ' ' + (skill.version ?? '(version unknown)') + ': ';
  if (skill.compatible) return prefix + 'matches CLI';
  const count = skill.different.length;
  const difference = prefix + skill.status + ' (' + count + (count === 1 ? ' file). ' : ' files). ');
  if (skill.status === 'edited') return difference + 'Review and preserve local edits before syncing.';
  if (skill.status === 'newer') return difference + 'Review CLI upgrade before syncing.';
  if (skill.id === 'codex') return difference + 'Review the installed Codex skill separately.';
  if (skill.status === 'unknown')
    return difference + 'Verify the original bundle and local changes before syncing.';
  if (skill.status === 'missing' && skill.id !== 'project' && skill.different.includes('SKILL.md'))
    return difference + 'Review the skill folder before running ' + cli + ' skill install' + target + '.';
  return difference + 'Review with ' + refresh + '.';
}

export function versionSummary(state, versions, manager) {
  const source = sourceVersion(state);
  const comparison = relation(source);
  const cli = runner(manager);
  const action =
    comparison === 'older'
      ? cli + ' update --all --dry-run'
      : comparison === 'newer'
        ? cli + ' upgrade'
        : null;
  const messages = [
    'CLI: ' + metadata.version,
    source
      ? 'Last full source baseline: ' +
        source +
        ' (' +
        comparison +
        ')' +
        (action ? '. Review with ' + action : '')
      : 'Last full source baseline: unknown (no recorded version)',
    ...versions.map((s) => skillMessage(s, manager)),
  ];
  if (!versions.length) messages.push('Skill: none detected');
  return { cli: metadata.version, source, relation: comparison, action, messages };
}

export async function diagnose(project, report, sources, manifest) {
  const findings = [];
  const issue = (severity, code, message) => findings.push({ severity, code, message });
  const error = (code, text) => issue('error', code, text),
    warn = (code, text) => issue('warning', code, text);
  const prefix = report.paths.components + '/';
  for (const f of report.missingFiles) error('missing-file', f);
  for (const f of report.modifiedFiles) warn('local-edit', f);
  for (const s of report.skills)
    if (!s.compatible) warn('skill-mismatch', skillMessage(s, report.packageManager));
  if (report.versions?.action)
    warn(
      'source-version',
      'Source baseline ' +
        report.versions.relation +
        ' than CLI. Review with ' +
        report.versions.action +
        '.',
    );
  if (!report.tracked) warn('manifest', 'No installation record. Local edits cannot be verified.');
  const req = createRequire(join(project, 'package.json'));
  const manager = Object.hasOwn(runners, report.packageManager) ? report.packageManager : 'npm';
  const add = manager === 'npm' ? 'npm install ' : manager + ' add ';
  const required = ['react', 'react-dom'];
  if (sources.has(prefix + 'LucideIconBase.tsx')) required.push('lucide-react');
  for (const name of required) {
    if (!manifest.dependencies?.[name] && !manifest.devDependencies?.[name])
      error(
        'dependency',
        'Missing dependency in package.json: ' +
          name +
          '. Run ' +
          add +
          (name === 'lucide-react' ? name + '@' + metadata.devDependencies[name] : name) +
          '.',
      );
    else
      try {
        req.resolve(name);
      } catch {
        error('dependency', 'Package not installed: ' + name + '. Run ' + manager + ' install.');
      }
  }
  const theme = await readFile(join(project, prefix, 'zerone-tokens.css'), 'utf8').catch(() => '');
  const declared = new Set(tokenSheet(theme).byName.keys());
  const known = new Set();
  const styles = [];
  const cssImport = (file, name) => {
    const relative = posix.relative(posix.dirname(file), prefix + name);
    const spec = JSON.stringify(relative.startsWith('.') ? relative : './' + relative);
    return (file.endsWith('.css') ? '@import ' : 'import ') + spec + ';';
  };
  for (const [path, body] of sources) {
    if (!path.match(/\.[mc]?[jt]sx?$|\.css$/)) continue;
    for (const [, name] of body.matchAll(/(--[\w-]+)\s*:/g)) declared.add(name);
    if (path === prefix + 'EmbeddedSvg.tsx') continue;
    const managed = path.startsWith(prefix);
    for (const [, spec] of body.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|@import\s*)['"]([^'"]+)['"]/g)) {
      if (!managed && /zerone-(tokens|typography)\.css$/.test(spec)) styles.push({ path, spec });
      if (
        !managed &&
        (/\/LucideIcon(?:\.tsx)?$/.test(spec) ||
          (spec === 'lucide-react' && /import\s+\*\s+as\s+\w+\s+from\s+['"]lucide-react/.test(body)))
      )
        warn('icon-catalog', path + ' imports a broad icon catalog. Prefer named imports.');
      if (!spec.startsWith('.')) continue;
      const target = posix.normalize(posix.join(posix.dirname(path), spec.split('?')[0]));
      if (target.startsWith('../')) continue;
      if (!managed && !target.startsWith(prefix)) {
        if (/zerone-(tokens|typography)\.css$/.test(target)) {
          error(
            'style-path',
            path + ' imports ' + spec + '. Replace it with ' + cssImport(path, posix.basename(target)),
          );
        }
        continue;
      }
      if (
        !['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx'].some((ext) =>
          existsSync(join(project, target + ext)),
        )
      )
        error('import', path + ' cannot resolve ' + spec);
    }
    for (const [, asset] of body.matchAll(/["'(](\/assets\/[\w./-]+\.(?:png|svg|webp|jpg))/g)) {
      if (!asset.startsWith('/' + report.paths.assets.slice(7) + '/') || asset.includes('..')) continue;
      if (
        !existsSync(join(project, 'public', asset)) &&
        !sources.get(prefix + 'EmbeddedSvg.tsx')?.includes(asset)
      )
        error('asset', path + ' references missing ' + asset);
    }
    for (const [, name] of body.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)) known.add(name);
  }
  for (const name of known)
    if (
      !declared.has(name) &&
      /^--(color|text|icon|bg|brand|font|border|radius|space|component|effect|support|number)-/.test(name)
    )
      warn('token', 'Unresolved token ' + name);
  const a = styles.findIndex((x) => x.spec.endsWith('tokens.css')),
    b = styles.findIndex((x) => x.spec.endsWith('typography.css'));
  const entry =
    styles[0]?.path ?? [...sources.keys()].find((path) => /^(src\/)?(?:main|index)\.[jt]sx?$/.test(path));
  const example = entry ?? 'src/main.tsx';
  const instructions =
    ' In ' +
    (entry ?? 'your entry file (example for src/main.tsx)') +
    ', load once in order: ' +
    cssImport(example, 'zerone-tokens.css') +
    ' ' +
    cssImport(example, 'zerone-typography.css');
  if (a < 0) error('theme', 'Missing zerone-tokens.css import.' + instructions);
  if (b < 0) warn('typography', 'Missing zerone-typography.css import.' + (a < 0 ? '' : instructions));
  if (a >= 0 && b >= 0 && a > b && styles[a].path === styles[b].path)
    warn('order', 'Import tokens before typography.' + instructions);
  const ignore = await readFile(join(project, '.gitignore'), 'utf8').catch(() => '');
  const internal = await readFile(join(project, '.zerone', '.gitignore'), 'utf8').catch(() => '');
  if (!/^\/?backups\/?\s*$/m.test(internal) && !/^\/?\.zerone\/backups\/?\s*$/m.test(ignore))
    warn('backups', 'Ignore .zerone/backups/ in Git, lint and type checks. Keep .zerone/install.json.');
  return findings;
}
