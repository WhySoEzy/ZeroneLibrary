import { readFile, readdir, writeFile } from 'node:fs/promises';

import { componentCatalog } from './zerone-components.mjs';

const references = new URL('../skills/zerone-library/references/', import.meta.url);
const editions = ['2.0', '2.0-lite'].map((directory) => ({
  directory,
  root: new URL(`../editions/${directory}/`, import.meta.url),
}));

async function writeReference(filename, lines) {
  await writeFile(new URL(filename, references), `${lines.join('\n\n')}\n`);
}

const editionHeading = ({ directory }) => directory === '2.0' ? '2.0' : '2.0 Lite';
const generated = '<!-- Generated from edition source by npm run generate:skill. -->';

const modulesByEdition = await Promise.all(editions.map(async ({ root }) => {
  const files = (await readdir(root)).map(name => [null, 'src/zerone/' + name]);
  const entries = await Promise.all([...componentCatalog(files)]
    .map(async ([command, path]) => {
      const name = path.slice('src/zerone/'.length);
      const source = await readFile(new URL(name, root), 'utf8');
      const exports = [...source.matchAll(/^export function ([A-Z]\w*)/gm)].map(([, exported]) => exported);
      const dependencies = [...new Set([...source.matchAll(/\bfrom ['"]\.\/([^'"]+)['"]/g)]
        .map(([, dependency]) => dependency))].sort();
      return { command, name, exports, dependencies };
    }));
  return entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}));

await writeReference('components.md', [
  '# Component library', generated,
  'Use the CLI name with `zerone add`. Icon and LucideIcon are utility modules without a sibling CSS file. Use ZeroneIcon from LucideIconBase.tsx with named lucide-react imports; LucideIcon is the legacy name-based renderer. Find the React module in your installed edition. Inspect its exported types and defaults for props and variants, and its stylesheet for state selectors. Direct sibling imports below include type imports. Trace transitive imports when copying individual components.',
  'Read [Component usage](component-usage.md) for anatomy, selection, patterns, and an implementation example.',
  ...editions.flatMap((edition, index) => [
    `## ${editionHeading(edition)}`,
    [
      '| CLI name | Module | Component exports | Direct sibling imports |',
      '| --- | --- | --- | --- |',
      ...modulesByEdition[index].map(({ command, name, exports, dependencies }) =>
        `| \`${command}\` | \`${name}\` | ${exports.join(', ')} | ${dependencies.join(', ') || '—'} |`),
    ].join('\n'),
  ]),
]);
