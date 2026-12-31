import { renameTokens } from './zerone-token-renames.mjs';

const tokenName = /^--[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const tokenNames = text => text.match(/(?<![\w-])--[a-z][\w-]*/g) ?? [];
const comments = /\/\*[\s\S]*?\*\//g;
const property = /^\s*(--[a-z][\w-]*)\s*:/;
const isGroup = (name, group) => name === group || name.startsWith(`${group}-`);
const declarationsFor = (sheet, name) => JSON.stringify((sheet.byName.get(name) ?? [])
  .map(({ block, value }) => [block.key, value.replace(/\r\n/g, '\n')]));

// Record the original ranges so edits leave the surrounding CSS and modes intact.
export function tokenSheet(css) {
  const blocks = new Map();
  const declarations = [];
  const stack = [];
  let start = 0;
  let parentheses = 0;
  const symbols = /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\\[\s\S]|[{}();]/g;

  function declaration(end, terminated) {
    if (!stack.length) return;
    const text = css.slice(start, end);
    const clean = text.replace(comments, match => ' '.repeat(match.length));
    const match = property.exec(clean);
    if (!match) return;
    const name = match[1];
    const block = stack.at(-1);
    const from = start + clean.indexOf(name);
    const value = clean.slice(match[0].length).trim();
    declarations.push({ name, block, from, to: end + Number(terminated), value });
  }

  for (const { 0: symbol, index } of css.matchAll(symbols)) {
    if (symbol === '(') parentheses++;
    else if (symbol === ')') parentheses--;
    else if (!parentheses && symbol === '{') {
      const selector = css.slice(start, index).replace(comments, '').trim();
      const selectors = [...(stack.at(-1)?.selectors ?? []), selector];
      const key = JSON.stringify(selectors.map(value => value.replace(/\s+/g, ' ')));
      stack.push({ key, selectors, close: 0 });
    } else if (!parentheses && symbol === '}') {
      declaration(index, false);
      const block = stack.pop();
      if (!block) throw new Error('Unexpected closing brace in zerone-tokens.css.');
      block.close = index;
      // Restore library declarations into the original block, before any appended app overrides.
      if (!blocks.has(block.key)) blocks.set(block.key, block);
    } else if (!parentheses && symbol === ';') declaration(index, true);
    else continue;
    if (!['(', ')'].includes(symbol)) start = index + 1;
  }
  if (stack.length || parentheses) throw new Error('Unclosed CSS block or function in zerone-tokens.css.');
  const byName = new Map();
  for (const entry of declarations) {
    if (!byName.has(entry.name)) byName.set(entry.name, []);
    byName.get(entry.name).push(entry);
  }
  return { css, blocks, declarations, byName };
}

export function withoutTokens(sheet, names) {
  const removed = sheet.declarations.filter(({ name }) => names.has(name));
  let end = 0;
  const pieces = [];
  for (const { from, to } of removed) {
    const line = sheet.css.lastIndexOf('\n', from - 1) + 1;
    const wholeLine = /^[\t ]*$/.test(sheet.css.slice(line, from)) && /^[\t ]*\r?\n/.test(sheet.css.slice(to));
    pieces.push(sheet.css.slice(end, wholeLine ? line : from));
    end = wholeLine ? sheet.css.indexOf('\n', to) + 1 : to;
  }
  return pieces.join('') + sheet.css.slice(end);
}

export function withTokens(sheet, bundled, names) {
  const added = new Map();
  const newline = sheet.css.includes('\r\n') ? '\r\n' : '\n';
  for (const entry of bundled.declarations) {
    if (!names.has(entry.name) || sheet.byName.get(entry.name)?.some(local => local.block.key === entry.block.key)) continue;
    const { key, selectors } = entry.block;
    if (!added.has(key)) added.set(key, { selectors, declarations: [] });
    const indent = '  '.repeat(selectors.length);
    const declaration = bundled.css.slice(entry.from, entry.to).trimEnd().replace(/\r?\n/g, newline).replace(/;?$/, ';');
    added.get(key).declarations.push(`${indent}${declaration}`);
  }
  const inserts = [];
  for (const [key, { selectors, declarations }] of added) {
    const block = sheet.blocks.get(key);
    if (block) {
      const line = sheet.css.lastIndexOf('\n', block.close - 1) + 1;
      const indent = /^[\t ]*$/.test(sheet.css.slice(line, block.close));
      const last = sheet.css.slice(0, block.close).replace(comments, '').trimEnd().at(-1);
      const prefix = last && !'{;}'.includes(last) ? ';' : '';
      const position = indent && !prefix ? line : block.close;
      inserts.push([position, `${position === line ? '' : prefix + newline}${declarations.join(newline)}${newline}${position === line ? '' : '  '.repeat(selectors.length - 1)}`]);
    } else {
      const before = selectors.map((selector, level) => `${'  '.repeat(level)}${selector} {`);
      const after = selectors.map((_, level) => `${'  '.repeat(level)}}`).reverse();
      inserts.push([sheet.css.length, newline + [...before, ...declarations, ...after, ''].join(newline)]);
    }
  }
  let css = sheet.css;
  for (const [position, text] of inserts.sort(([a], [b]) => b - a)) css = css.slice(0, position) + text + css.slice(position);
  return css;
}

export function parseTokenGroups(input) {
  if (!input.length || input.length % 2 === 0 || input.some((value, index) => (value === '--and') !== (index % 2 === 1))) {
    throw new Error('Use <group> [--and <group> ...].');
  }
  return input.filter(value => value !== '--and');
}

export function matchingTokenGroups(bundled, targets, batches) {
  const names = new Set();
  const shipped = [...bundled.byName.keys()];
  for (const target of targets) {
    const name = target.startsWith('--') ? target : `--${target.replaceAll('/', '-')}`;
    if (!tokenName.test(name)) throw new Error(`Invalid token group ${target}. Use a path such as color/primary.`);
    const direct = shipped.filter(token => isGroup(token, name));
    const renamed = renameTokens(name, batches ?? []);
    const found = direct.length ? direct : shipped.filter(token => isGroup(token, renamed));
    const prefix = direct.length ? name : renamed;
    if (!found.some(token => token !== prefix)) throw new Error(`No token group matches ${target}. Pass a group such as color/primary.`);
    for (const token of found) names.add(token);
  }
  return names;
}

export function tokenReferences(files, known) {
  const roots = new Map();
  const review = new Map();
  for (const [path, raw] of files) {
    const code = raw.replace(comments, '');
    for (const name of tokenNames(code)) if (known.has(name)) roots.set(name, path);
    const prefixes = [...code.matchAll(/(--[\w-]*)(?:\$\{|["'`]\s*\+)/g)].map(match => match[1]);
    // A computed CSSOM argument or escaped CSS identifier can resolve to a token at runtime.
    if (/\b(?:getPropertyValue|setProperty|removeProperty|registerProperty)\s*\(\s*(?!['"`\s])|(?:var\s*\(|--[\w-]*)(?:\\[\da-fA-F]|\\-)|var\s*\(\s*\$\{/.test(code)) prefixes.push('--');
    for (const prefix of prefixes) {
      for (const name of known) if (name.startsWith(prefix)) review.set(name, path);
    }
  }
  return { roots, review };
}

export function tokenClosure(sheets, seeds) {
  const reasons = new Map(seeds);
  const pending = [...reasons.keys()];
  for (const name of pending) {
    for (const sheet of sheets) {
      for (const { value } of sheet.byName.get(name) ?? []) {
        for (const dependency of tokenNames(value)) {
          if (reasons.has(dependency)) continue;
          reasons.set(dependency, name);
          pending.push(dependency);
        }
      }
    }
  }
  return reasons;
}

export function planTokenUpgrade(local, base, release, declined, pruned, referenced) {
  const replace = new Set();
  const add = new Set();
  const conflicts = [];
  for (const name of release.byName.keys()) {
    if (declined.has(name)) continue;
    if (!base.byName.has(name)) {
      if (!local.byName.has(name)) add.add(name);
      else if (declarationsFor(local, name) !== declarationsFor(release, name)) conflicts.push(name);
    } else if (!local.byName.has(name)) {
      if (pruned.has(name) && referenced.has(name)) add.add(name);
    } else if (declarationsFor(base, name) !== declarationsFor(release, name)) {
      if (declarationsFor(local, name) === declarationsFor(base, name)) replace.add(name);
      else if (declarationsFor(local, name) !== declarationsFor(release, name)) conflicts.push(name);
    }
  }
  // A declined or locally removed token can make an incoming binding unusable.
  const missing = new Set([...release.byName.keys()].filter(name => !local.byName.has(name) && !add.has(name)));
  const defer = new Map();
  for (const name of [...replace, ...add]) {
    const required = tokenClosure([release], [[name, name]]);
    const unavailable = [...required.keys()].find(dependency => missing.has(dependency));
    if (unavailable) {
      defer.set(name, unavailable);
      replace.delete(name);
      add.delete(name);
    }
  }
  for (const name of add) missing.delete(name);
  const pending = new Set([...replace, ...add]);
  const css = pending.size ? withTokens(tokenSheet(withoutTokens(local, replace)), release, pending) : local.css;
  return { css, add, replace, conflicts, defer };
}

export function unusedTokens(local, bundled, files) {
  const { roots, review } = tokenReferences(files, new Set(local.byName.keys()));
  for (const [name, entries] of local.byName) {
    const signatures = items => JSON.stringify(items?.map(({ block, value }) => [block.key, value.replace(/\r\n/g, '\n')]));
    if (signatures(entries) !== signatures(bundled.byName.get(name))) roots.set(name, 'local declaration');
  }
  const outsideDeclarations = withoutTokens(local, new Set(local.byName.keys()));
  for (const name of tokenNames(outsideDeclarations.replace(comments, ''))) roots.set(name, 'zerone-tokens.css');
  const used = tokenClosure([local], [...roots, ...review]);
  return { removable: new Set([...local.byName.keys()].filter(name => !used.has(name))), review };
}

export function unusedComponents(candidates, files, sourcePath = 'src/zerone') {
  const entries = [...candidates.values()];
  const candidatesByPath = new Set(entries.flatMap(entry => entry.paths));
  const pending = [...files].filter(([path]) => !candidatesByPath.has(path));
  const kept = new Set();
  const review = new Set();
  for (const [path, raw] of pending) {
    const code = raw.replace(comments, '');
    const computed = /\b(?:import|require)\s*\(\s*(?!['"\s])|\b(?:import|require)\s*\(\s*['"][^'"\r\n]*['"]\s*\+|\bimport\.meta\.glob\b/.test(code);
    if (computed) review.add(path);
    const imports = new Set([...code.matchAll(/(?:\bfrom\s*|\b(?:import|require)\s*(?:\(\s*)?|@import\s*(?:url\(\s*)?)(['"])([^'"\r\n]+)\1/g)]
      .map(([, , specifier]) => specifier.split('/').at(-1).toLowerCase()));
    // Library files declare their dependencies through imports. App markup can also use the CSS classes directly.
    const appCode = path.startsWith(sourcePath + '/') || /\.(?:css|scss|sass|less|styl)$/i.test(path) ? '' : code;
    const strings = [...appCode.matchAll(/(['"`])([\w-]+(?:[\t ]+[\w-]+)*)\1/g)];
    const classes = new Set(strings.flatMap(([, , value]) => value.split(/\s+/)));
    const prefixes = [...appCode.matchAll(/['"`]([\w-]+-)(?:\$\{|['"`]\s*\+)/g)].map(match => match[1]);
    for (const entry of entries) {
      if (kept.has(entry.name)) continue;
      const dynamicClass = prefixes.some(prefix => entry.classes.some(name => name.startsWith(prefix)));
      if (!computed && !dynamicClass && !entry.modules.some(name => imports.has(name)) && !entry.classes.some(name => classes.has(name))) continue;
      if (dynamicClass) review.add(path);
      kept.add(entry.name);
      for (const owned of entry.paths) pending.push([owned, files.get(owned)]);
    }
  }
  return { removable: entries.filter(entry => !kept.has(entry.name)), review };
}
