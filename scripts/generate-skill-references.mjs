import { readFile, readdir, writeFile } from 'node:fs/promises';

const references = new URL('../skills/zerone/references/', import.meta.url);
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
  const files = new Set(await readdir(root));
  const entries = await Promise.all([...files].sort()
    .filter((name) => name.endsWith('.tsx') && files.has(name.replace(/\.tsx$/, '.css')))
    .map(async (name) => {
      const source = await readFile(new URL(name, root), 'utf8');
      const exports = [...source.matchAll(/^export function ([A-Z]\w*)/gm)].map(([, exported]) => exported);
      const dependencies = [...new Set([...source.matchAll(/\bfrom ['"]\.\/([^'"]+)['"]/g)]
        .map(([, dependency]) => dependency))].sort();
      return { name, exports, dependencies };
    }));
  return entries.filter(({ exports }) => exports.length);
}));

await writeReference('components.md', [
  '# Component library', generated,
  'Find the React module in your installed edition. Inspect its exported types and defaults for props and variants, and its stylesheet for state selectors. Direct sibling imports below include type imports. Trace transitive imports when copying individual components.',
  'Read [Component usage](component-usage.md) for anatomy, selection, patterns, and an implementation example.',
  ...editions.flatMap((edition, index) => [
    `## ${editionHeading(edition)}`,
    [
      '| Module | Component exports | Direct sibling imports |',
      '| --- | --- | --- |',
      ...modulesByEdition[index].map(({ name, exports, dependencies }) =>
        `| \`${name}\` | ${exports.join(', ')} | ${dependencies.join(', ') || '—'} |`),
    ].join('\n'),
  ]),
]);
