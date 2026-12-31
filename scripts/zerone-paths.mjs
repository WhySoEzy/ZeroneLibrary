import { posix } from 'node:path';
import { readdir, rmdir } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { projectTokenFiles } from './zerone-token-renames.mjs';

export function installationPaths(input = 'src/zerone') {
  if (typeof input !== 'string') throw new Error('Invalid installation path.');
  const components = input.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/$/, '');
  const [base, ...folders] = components.split('/');
  if (base !== 'src' || !folders.length || folders.some(name =>
    !/^[a-zA-Z0-9_-]+$/.test(name) ||
    /^(?:node_modules|dist|build|out|coverage|con|prn|aux|nul|com\d|lpt\d)$/i.test(name))) {
    throw new Error('Use a project-relative path like src/bluesea with letters, digits, underscores or hyphens.');
  }
  return { components, assets: 'public/assets/' + folders.at(-1) };
}

export async function choosePaths(input, edition) {
  if (input !== undefined || !process.stdin.isTTY || !process.stdout.isTTY || process.env.CI) {
    return installationPaths(input);
  }
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const lines = prompt[Symbol.asyncIterator]();
  const ask = async question => {
    process.stdout.write(question);
    const { value, done } = await lines.next();
    if (done) throw new Error('Installation cancelled.');
    return value.trim();
  };
  try {
    const folder = await ask('Folder name under src/ (press Enter for zerone): ');
    const layout = installationPaths(folder ? 'src/' + folder : undefined);
    console.log(`Zerone ${edition}\nComponents: ${layout.components}/\nAssets: ${layout.assets}/`);
    if (/^(?:y(?:es)?)?$/i.test(await ask('Install Zerone? [Y/n] '))) return layout;
    console.log('Installation cancelled.');
    return null;
  } finally {
    prompt.close();
  }
}

export function remapPath(path, from, to) {
  for (const key of ['components', 'assets']) {
    if (path.startsWith(from[key] + '/')) return to[key] + path.slice(from[key].length);
  }
  return path;
}

export function rewriteAssets(data, from, to) {
  if (from.assets === to.assets) return data;
  // Embedded SVG lookup keys and their callers must use the same public URL.
  const old = from.assets.slice('public'.length) + '/';
  const url = to.assets.slice('public'.length) + '/';
  return Buffer.from(data.toString('utf8').replaceAll(old, url));
}

const code = /\.(?:[cm]?[jt]sx?|css|scss|sass|less|styl|html?|vue|svelte|astro|mdx|svg)$/i;
const config = /(?:^|\/)(?:[jt]sconfig(?:\.[\w-]+)?|components)\.json$/;

function rewriteReferences(text, file, destination, from, to, managed, recorded) {
  const relative = (target) => {
    const result = posix.relative(posix.dirname(destination), target);
    return result.startsWith('.') ? result : './' + result;
  };
  function rewrite(specifier) {
    const [, path, suffix] = /^([^?#]*)(.*)$/.exec(specifier);
    const alias = ['@/', '~/', '/src/', 'src/'].find(prefix => path.startsWith(prefix));
    const local = /^\.\.?\//.test(path);
    if (!alias && !local) return specifier;
    const resolved = alias ? 'src/' + path.slice(alias.length) : posix.join(posix.dirname(file), path);
    const target = remapPath(resolved + '/', from, to).slice(0, -1);
    if (resolved === target && destination === file) return specifier;
    const isOwned = managed.has(resolved) || managed.has(resolved + '.tsx') || managed.has(resolved + '.ts') ||
      managed.has(resolved.replace(/\.js$/, '.tsx')) || resolved === from.components || resolved.endsWith('/*');
    const mapped = isOwned ? target : resolved;
    if (alias) return alias + mapped.slice(4) + suffix;
    return relative(mapped) + suffix;
  }
  // Rewrite static module specifiers, including literal dynamic imports and CSS imports.
  const imports = /(\bfrom\s*|\b(?:import|require)\s*(?:\(\s*)?|@import\s*|url\(\s*|new URL\(\s*)(['"\`])([^'"\`\r\n]+)\2/g;
  text = text.replace(imports, (all, lead, quote, path) =>
    lead + quote + rewrite(path) + quote);
  if (config.test(file)) {
    text = text.replace(/"((?:\.\/)?src\/[^"]+)"/g, (all, path) => '"' + rewrite(path) + '"');
  }
  if (from.assets !== to.assets) {
    const old = from.assets.slice(6) + '/';
    const url = to.assets.slice(6) + '/';
    text = text.replaceAll(old, (match, index) => {
      if (index && !/['"\x60(\s=]/.test(text[index - 1])) return match;
      const tail = text.slice(index + old.length).match(/^[\w.\/-]+/)?.[0];
      if (!managed.has(from.assets + '/' + tail) && !managed.has(recorded)) return match;
      return url;
    });
  }
  return text;
}

// Require a complete file set and evidence beyond matching filenames.
async function verifyFolder(state, root, target, { read, hash }) {
  let matches = 0;
  for (const [path, digest] of Object.entries(state.files)) {
    if (!path.startsWith(root + '/')) continue;
    const actual = target + path.slice(root.length);
    const data = await read(actual);
    if (!data) return 'Missing tracked file: ' + actual;
    if (hash(data) === digest) matches++;
  }
  if (!matches) return 'No matching file fingerprints in ' + target;
}

export async function renamedFolders(project, state, from, inspect) {
  const candidates = [];
  if (!await inspect.folder('src')) return candidates;
  for await (const file of projectTokenFiles(project + '/src', readdir, 'src/')) {
    if (!file.endsWith('/zerone-tokens.css')) continue;
    const folder = posix.dirname(file);
    try {
      installationPaths(folder);
      if (!await verifyFolder(state, from.components, folder, inspect)) candidates.push(folder);
    } catch {
      // Invalid paths, symbolic links and unreadable candidates cannot be recommended.
    }
  }
  return candidates;
}

// Build the entire plan before writing. App-owned files stay in place.
export async function planMove(project, state, from, to, inspect) {
  const { read, hash, folder } = inspect;
  if (state.assetRoot !== from.assets) throw new Error('Run zerone update --all for this edition to migrate assets first.');
  const a = from.components.toLowerCase(), b = to.components.toLowerCase();
  if (a === b || a.startsWith(b + '/') || b.startsWith(a + '/')) {
    throw new Error('Choose a distinct folder outside the current installation.');
  }
  const managed = new Set(Object.keys(state.files));
  for (const path of managed) {
    if (path.includes('\\') || path.includes(':') || path.split('/').some(part => !part || part === '..' || part === '.')) {
      throw new Error('Invalid file in the installation record.');
    }
  }
  const current = { ...from };
  for (const key of ['components', 'assets']) {
    if (from[key] === to[key] || ![...managed].some(path => path.startsWith(from[key] + '/'))) continue;
    const source = await folder(from[key]);
    const target = await folder(to[key]);
    if (source) {
      if (target && (await readdir(target)).length) throw new Error('Destination must be empty: ' + to[key]);
    } else {
      if (!target) throw new Error('Missing both ' + from[key] + ' and ' + to[key] + '. Check the folder name.');
      const problem = await verifyFolder(state, from[key], to[key], inspect);
      if (problem) throw new Error(problem + '. Cannot verify the renamed folder.');
      current[key] = to[key];
    }
  }
  // Index by physical location so a renamed file is scanned only once.
  const files = new Map();
  for (const path of managed) {
    if (remapPath(path, from, to) !== path) files.set(remapPath(path, from, current), path);
  }
  const links = [];
  for await (const path of projectTokenFiles(project, readdir, '', path => links.push(path))) {
    if (!files.has(path) && (code.test(path) || config.test(path)) && !/^(?:skills|\.agents|\.claude)\//.test(path)) files.set(path, path);
  }
  if (links.length) throw new Error('Review symbolic links before moving: ' + links.join(', '));
  const writes = [], deletes = [], next = { ...state, paths: to, assetRoot: to.assets, files: {} };
  for (const path of managed) next.files[remapPath(path, from, to)] = state.files[path];
  for (const [path, recorded] of files) {
    const destination = managed.has(recorded) ? remapPath(recorded, from, to) : path;
    const old = await read(path);
    if (!old) throw new Error('Missing file: ' + path + '. Restore it before moving.');
    let incoming = old;
    if (code.test(path) || config.test(path)) {
      const text = old.toString('utf8');
      if (!Buffer.from(text).equals(old)) throw new Error('Expected UTF-8 in ' + path);
      incoming = Buffer.from(rewriteReferences(text, path, destination, from, to, managed, recorded));
    }
    if (path !== destination) {
      if (await read(destination)) throw new Error('Destination exists: ' + destination);
      writes.push({ path: destination, old: null, incoming });
      deletes.push({ path, old, incoming: null });
    } else if (!old.equals(incoming)) {
      writes.push({ path, old, incoming });
    }
    if (managed.has(recorded) && hash(old) === state.files[recorded]) next.files[destination] = hash(incoming);
  }
  return { next, changes: [...writes, ...deletes], deletes, renamed: current.components !== from.components };
}

export async function removeEmptyFolders(deletes, from, resolve) {
  const folders = new Set();
  for (const { path } of deletes) {
    for (let dir = posix.dirname(path); dir.startsWith(from.assets + '/') || dir === from.assets || dir === from.components; dir = posix.dirname(dir)) {
      folders.add(dir);
    }
  }
  for (const folder of [...folders].sort((a, b) => b.length - a.length)) {
    try { await rmdir(await resolve(folder)); }
    catch (error) {
      if (!['ENOTEMPTY', 'ENOENT', 'EEXIST'].includes(error.code)) console.warn('Could not remove empty folder ' + folder);
    }
  }
}
