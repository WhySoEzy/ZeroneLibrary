import { readFile } from 'node:fs/promises';

const defaultSource = 'src/zerone/';
// Slot content imported by the site's Usage examples, beyond the component's own imports.
export const usageImports = new Map([
  ['app-navbar', ['LucideIcon']],
  ['button', ['Icon']],
  ['button-group', ['Button', 'Icon']],
  ['drawer', ['ButtonGroup', 'Button']],
  ['inline-content', ['Icon']],
  ['modal', ['ButtonGroup', 'Button']],
  ['text-input', ['LucideIcon']],
]);
const componentName = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const foundation = ['zerone-tokens.css', 'zerone-typography.css', 'LICENSE', 'LUCIDE-LICENSE', 'THIRD_PARTY_NOTICES.md'];

export function componentCatalog(files, source = defaultSource) {
  const paths = new Set(files.map(([, path]) => path));
  return new Map([...paths].sort()
    .filter((path) => path.startsWith(source) && path.endsWith('.tsx'))
    .map((path) => path.slice(source.length, -4))
    .filter((name) => paths.has(`${source}${name}.css`) || name === 'Icon' || name === 'LucideIcon')
    .map((name) => [componentName(name), `${source}${name}.tsx`])
    .sort(([left], [right]) => left.localeCompare(right)));
}

export async function componentFiles(files, catalog, components, excludedExamples = new Set(), source = defaultSource, assets = 'public/assets/zerone') {
  const available = new Map(files.map(([from, path]) => [path, from]));
  const selected = new Set();

  async function include(path) {
    if (selected.has(path)) return;
    const from = available.get(path);
    if (!from) throw new Error(`The bundled Zerone source is missing ${path}.`);
    selected.add(path);
    if (!/\.(?:tsx|css)$/.test(from) || /\/EmbeddedSvg\.tsx$/.test(path)) return;
    const contents = await readFile(from, 'utf8');
    const imports = contents.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|@import\s*)['"]\.\/([\w.-]+)['"]/g);
    for (const [, name] of imports) {
      await include(`${source}${/\.(?:css|tsx)$/.test(name) ? name : `${name}.tsx`}`);
    }
    for (const [asset] of contents.matchAll(/\/assets\/[\w./-]+\.(?:svg|png|webp|jpe?g|gif|avif)\b/g)) {
      const publicPath = ('public' + asset).replace(/^public\/assets\/zerone\//, assets + '/');
      if (available.has(publicPath)) await include(publicPath);
      else {
        const embedded = available.get(`${source}EmbeddedSvg.tsx`);
        if (!embedded || !(await readFile(embedded, 'utf8')).includes(`"${asset}":`)) {
          throw new Error(`The bundled Zerone source is missing ${publicPath}.`);
        }
        await include(`${source}EmbeddedSvg.tsx`);
      }
    }
  }

  for (const component of components) {
    if (!catalog.has(component)) throw new Error(`Unknown component ${component}. Run zerone list to see available names.`);
  }
  for (const component of components) {
    await include(catalog.get(component));
    // Respect prune/skip for optional examples. Real module imports always win.
    for (const name of usageImports.get(component) ?? []) {
      if (!excludedExamples.has(componentName(name))) await include(`${source}${name}.tsx`);
    }
  }
  for (const name of foundation) await include(`${source}${name}`);
  return files.filter(([, path]) => selected.has(path));
}
