import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { renameTokens } from './zerone-token-renames.mjs';
import { planTokenUpgrade, tokenSheet, withoutTokens } from './zerone-prune.mjs';

// Store the shipped CSS once, before renames and pruning. The file digest alone
// cannot distinguish a new library default from a deliberate project choice.
// Never snapshot project-owned CSS or emit values from an installation record.
export function recordBase(raw) {
  return deflateRawSync(raw).toString('base64');
}

export function readBase(state) {
  if (!state.tokenBaseline) return null;
  try {
    const css = inflateRawSync(Buffer.from(state.tokenBaseline, 'base64'), {
      maxOutputLength: 4 * 1024 * 1024,
    });
    return tokenSheet(renameTokens(css.toString('utf8'), state.tokenRenames ?? []));
  } catch {
    throw Error(
      'Invalid token baseline in .zerone/install.json. Restore the installation record from a backup.',
    );
  }
}

const signature = (entries) => JSON.stringify(entries?.map(({ block, value }) => [block.key, value]));

// The target already excludes pruned and declined tokens. Keep app-owned CSS
// in place, including custom selectors and comments outside managed declarations.
export function mergeTheme(old, base, target, switching, tokenPath = 'zerone-tokens.css') {
  const local = tokenSheet(old.toString('utf8'));
  const release = tokenSheet(target.toString('utf8'));
  if (![...local.byName.keys()].some((k) => release.byName.has(k))) {
    throw Error('Cannot recognize the local palette. Review ' + tokenPath + ' before continuing.');
  }
  const retained = [],
    removed = new Set(),
    incompatible = new Set();
  for (const [name, entries] of local.byName) {
    const original = base.byName.get(name);
    const changed = signature(original) !== signature(entries);
    if (switching && original && !release.byName.has(name)) {
      if (changed) incompatible.add(name);
      else removed.add(name);
    } else if (changed && signature(entries) !== signature(release.byName.get(name))) retained.push(name);
  }
  if (switching) {
    for (const name of release.byName.keys()) {
      if (base.byName.has(name) && !local.byName.has(name)) incompatible.add(name);
    }
  }
  // Reuse the same three-way merge as upgrade. A conflicting token keeps
  // its local value, even when other tokens can be updated independently.
  const plan = planTokenUpgrade(local, base, release, new Set(), new Set(), new Map());
  const css = removed.size ? withoutTokens(tokenSheet(plan.css), removed) : plan.css;
  if (switching) {
    for (const name of plan.defer.keys()) incompatible.add(name);
    for (const name of plan.conflicts) if (!base.byName.has(name)) incompatible.add(name);
    for (const [, name] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/var\(\s*(--[\w-]+)/g))
      if (removed.has(name)) incompatible.add(name);
  }
  return {
    incoming: Buffer.from(css),
    retained,
    incompatible: [...incompatible],
    conflicts: plan.conflicts,
    deferred: [...plan.defer.keys()],
    added: [...plan.add],
    replaced: [...plan.replace],
  };
}
