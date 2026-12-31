import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const inventory = join(root, 'docs/asset-review.json');
const read = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const checksum = (bytes) => createHash('sha256').update(bytes).digest('hex');
const current = {};
for (const edition of ['2.0', '2.0-lite']) {
  const dir = join(root, 'editions', edition);
  assert.equal(
    read(join(dir, 'LUCIDE-LICENSE')).trim(),
    read(join(root, 'node_modules/lucide-react/LICENSE')).trim(),
  );
  const entries = {};
  const base = join(dir, 'public/assets/zerone');
  for (const path of readdirSync(base, { recursive: true }).sort()) {
    if (!/\.[^/]+$/.test(path)) continue;
    assert.match(path, /\.(svg|png)$/);
    entries[path.replaceAll('\\', '/')] = checksum(
      path.endsWith('.svg')
        ? read(join(base, path))
        : readFileSync(join(base, path)),
    );
  }
  const svg = read(join(dir, 'EmbeddedSvg.tsx'));
  for (const [, file, uri] of svg.matchAll(
    /"\/assets\/zerone\/([^"]+)":\s*"(data:image\/svg\+xml,[^"]+)"/g,
  )) {
    const content = decodeURIComponent(uri.slice(uri.indexOf(',') + 1));
    assert.doesNotMatch(
      content,
      /<script\b|\son\w+=|(?:href|src)=["'](?:https?:|javascript:)/i,
    );
    entries['embedded/' + file] = checksum(content);
  }
  assert.equal(
    Object.keys(entries).filter((k) => k.startsWith('embedded/')).length,
    (svg.match(/data:image\/svg/g) || []).length,
  );
  if (edition === '2.0') Object.assign(current, entries);
  else assert.deepEqual(entries, current);
}
const old = JSON.parse(read(inventory));
const review = {};
for (const [file, hash] of Object.entries(current)) {
  const category = file.replace(/^embedded\//, '').split('/')[0];
  const origin =
    category === 'playground' && !file.endsWith('no-data.svg')
      ? 'social mark'
      : category === 'file-attachment'
        ? 'document icon'
        : category === 'flags'
          ? 'flag'
          : category === 'brand'
            ? 'Zerone logo'
            : 'UI artwork';
  review[file] =
    old[file]?.hash === hash ? old[file] : { hash, origin, rightsEvidence: '' };
}
if (process.argv.includes('--refresh'))
  writeFileSync(inventory, JSON.stringify(review, null, 2) + '\n');
else
  assert.deepEqual(
    old,
    review,
    'Review changed assets with node scripts/check-assets.mjs --refresh',
  );
const pending = Object.entries(review).filter(
  ([, item]) => !item.rightsEvidence?.trim(),
);
console.log(
  Object.keys(review).length,
  'asset entries per edition. Missing evidence:',
  pending.length,
);
if (process.argv.includes('--public') && pending.length)
  throw Error('Unresolved asset rights. See docs/asset-review.json');
