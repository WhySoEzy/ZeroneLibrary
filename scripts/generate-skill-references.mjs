import { readFile, readdir, writeFile } from 'node:fs/promises';

const references = new URL('../skills/zerone/references/', import.meta.url);
const editions = await Promise.all(['2.0', '2.0-lite'].map(async (directory) => {
  const root = new URL(`../editions/${directory}/`, import.meta.url);
  const markdown = await readFile(new URL('zerone-library.md', root), 'utf8');
  // Take only the catalog sections. The legacy guide repeats the Typography heading.
  const catalog = markdown.replace(/\r\n/g, '\n').split('\n## Agent Usage')[0];
  const sections = new Map([...catalog.matchAll(/^## (.+)\n\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)]
    .map(([, heading, body]) => [heading, body.trim()]));
  return { directory, root, sections };
}));

async function writeReference(filename, lines) {
  await writeFile(new URL(filename, references), `${lines.join('\n\n')}\n`);
}

function tables(edition, names) {
  return names.flatMap((name) => {
    const table = edition.sections.get(name);
    if (!table?.startsWith('| Variable |')) {
      throw new Error(`Missing ${name} token table in ${edition.directory}`);
    }
    return [`### ${name}`, table];
  });
}

const editionHeading = ({ directory }) => directory === '2.0' ? '2.0' : '2.0 Lite';
const generated = '<!-- Generated from edition source by npm run generate:skill. -->';

for (const [filename, title, guidance, sectionNames] of [
  ['global-tokens.md', 'Global tokens', 'Use primitives for palette and scale definitions. Prefer a semantic alias when styling UI.', ['Global']],
  ['alias-tokens.md', 'Alias tokens', 'Choose semantic roles. The tables preserve the source bindings and resolved values for each mode.', ['Alias: Color', 'Alias: Number', 'Alias: Effect']],
  ['typography.md', 'Typography', 'Use the typography stylesheet for exact classes when the installed edition includes it. Otherwise use the declared font tokens. Choose Web or App roles for the matching layout, and use component type roles within components. Keep semantic heading levels independent of visual styles.', ['Typography']],
]) {
  await writeReference(filename, [
    `# ${title}`, generated, guidance,
    ...editions.flatMap((edition) => [`## ${editionHeading(edition)}`, ...tables(edition, sectionNames)]),
  ]);
}

if (editions[1].sections.has('Components')) {
  throw new Error('The Lite catalog unexpectedly contains a Component tier.');
}
await writeReference('component-tokens.md', [
  '# Component tokens', generated,
  'This tier is available in 2.0. Use it for targeted component customization and keep its source bindings. For Lite, consult [Alias tokens](alias-tokens.md).',
  ...tables(editions[0], ['Components']),
]);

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
