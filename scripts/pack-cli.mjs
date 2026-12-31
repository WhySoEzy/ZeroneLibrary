// Build a scoped distribution separately so the legacy GitHub dependency stays installable.
import { createHash } from 'node:crypto';
import baseline from './zerone-skill-baseline.json' with { type: 'json' };
import { readFile, cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import manifest from '../package.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(process.argv[2] || join(tmpdir(), 'zerone-pack'));
await mkdir(output, { recursive: true });
const stage = await mkdtemp(join(tmpdir(), 'zerone-distribution-'));
try {
  const { private: _, scripts, ...pkg } = manifest;
  pkg.name = '@zeronelibrary/cli';
  pkg.publishConfig = { access: 'public' };
  for (const file of [...pkg.files, 'README.md', 'LICENSE']) {
    await cp(join(root, file), join(stage, file), { recursive: true });
  }
  await writeFile(join(stage, 'package.json'), JSON.stringify(pkg, null, 2));
  const result = JSON.parse(
    execFileSync(
      process.execPath,
      [
        process.env.npm_execpath,
        'pack',
        '--ignore-scripts',
        '--json',
        '--pack-destination',
        output,
      ],
      { cwd: stage, encoding: 'utf8' },
    ),
  )[0];
  const unexpected = result.files.find(
    ({ path }) =>
      (!['package.json', 'README.md', 'LICENSE'].includes(path) &&
        !pkg.files.some((entry) =>
          entry.endsWith('/') ? path.startsWith(entry) : path === entry,
        )) ||
      /(^|\/)(?:\.|node_modules\/)|\.(?:log|pem|key|zip|tgz|env)$/i.test(path),
  );
  if (unexpected) throw Error('Unexpected package entry ' + unexpected.path);
  const paths = new Set(result.files.map((f) => f.path));
  for (const file of [
    'LICENSE',
    'README.md',
    'THIRD_PARTY_NOTICES.md',
    pkg.bin.zerone,
    'skills/zerone-library/SKILL.md',
    ...['2.0', '2.0-lite'].flatMap((ed) =>
      [
        'LUCIDE-LICENSE',
        'Button.tsx',
        'zerone-tokens.css',
        'zerone-typography.css',
      ].map((f) => 'editions/' + ed + '/' + f),
    ),
  ]) {
    if (!paths.has(file)) throw Error('Missing ' + file);
  }
  const skillKeys = [...paths]
    .filter((path) => path.startsWith('skills/zerone-library/'))
    .map((path) => path.slice('skills/zerone-library/'.length));
  if (skillKeys.some((key) => !baseline.files[key]))
    throw Error('Missing skill baseline for new files');
  for (const [key, expected] of Object.entries(baseline.files)) {
    const file =
      key === 'LICENSE'
        ? key
        : key.startsWith('assets/')
          ? key.replace('assets/', 'editions/')
          : 'skills/zerone-library/' + key;
    if (!paths.has(file)) throw Error('Missing packaged skill input ' + key);
    const content = await readFile(join(stage, file), 'utf8');
    if (
      createHash('sha256')
        .update(content.replaceAll('\r\n', '\n'))
        .digest('hex') !== expected
    )
      throw Error(
        'Update skill baseline for ' + key + ' and retain historical hashes.',
      );
  }
  console.log(result.filename, result.entryCount, result.integrity);
} finally {
  await rm(stage, { recursive: true, force: true });
}
