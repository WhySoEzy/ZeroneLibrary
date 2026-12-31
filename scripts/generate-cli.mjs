import { groups, recipes } from './composition.mjs';
import ts from 'typescript';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { commands, options } from './zerone-commands.mjs';
import { componentCatalog, usageImports } from './zerone-components.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const categories = {
  navigation: 'app-bar-header app-navbar breadcrumb page-controls pagination sidebar tab progress-step',
  forms:
    'text-area text-input search-bar combo-field input-stepper dropdown tree-select date-picker date-field calendar calendar-cell pin label slider selection-controls segmented-controls star-rating language-switcher theme-switcher',
  actions: 'action-button button button-group close-button export-button',
  feedback: 'alert badge indicator loading progress-bar skeleton-loading toast tooltip',
  overlays: 'bottom-sheet drawer modal',
  files: 'dropzone file-attachment upload progress-upload',
  display:
    'accordion avatar brand-logo chart divider icon inline-content lucide-icon small-header table table-cell tag user',
};
const sizes = {
  fill: 'small-header text-input text-area combo-field date-field date-picker dropdown search-bar tree-select dropzone progress-bar progress-upload table alert accordion slider divider',
  fixed: 'avatar icon lucide-icon close-button selection-controls calendar-cell',
  constrained: 'sidebar modal drawer bottom-sheet calendar toast tooltip',
  flexible: 'chart',
};
const lookup = (map, name) => Object.keys(map).find((key) => map[key].split(' ').includes(name));

const components = {};
const dir = join(root, 'editions', '2.0');
for (const [name, path] of componentCatalog((await readdir(dir)).map((n) => [null, 'src/zerone/' + n]))) {
  const file = path.split('/').pop(),
    symbol = file.slice(0, -4),
    source = await readFile(join(dir, file), 'utf8');
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const defs = new Map(
    tree.statements
      .filter((n) => ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n))
      .map((n) => [n.name.text, n]),
  );
  const props = {},
    seen = new Set();
  function collect(node) {
    if (!node || seen.has(node)) return;
    seen.add(node);
    if (ts.isTypeReferenceNode(node)) collect(defs.get(node.typeName.getText()));
    if (ts.isTypeAliasDeclaration(node)) collect(node.type);
    for (const t of node.types ?? []) collect(t);
    for (const clause of node.heritageClauses ?? [])
      for (const t of clause.types) collect(defs.get(t.expression.getText()));
    for (const m of node.members ?? [])
      if (ts.isPropertySignature(m) && m.type)
        props[m.name.getText()] = { type: m.type.getText().replace(/\s+/g, ' '), required: !m.questionToken };
  }
  const fn = tree.statements.find((n) => ts.isFunctionDeclaration(n) && n.name?.text === symbol);
  collect(fn?.parameters[0]?.type);
  collect(defs.get(symbol + 'Props'));
  if (props.href && defs.has(symbol + 'LinkProps')) props.href = { type: 'string', required: false };
  const defaults = {};
  for (const el of fn?.parameters[0]?.name?.elements ?? []) {
    const key = (el.propertyName ?? el.name).getText();
    if (el.initializer && props[key]) defaults[key] = el.initializer.getText().replace(/\s+/g, ' ');
  }
  const category = lookup(categories, name);
  if (!category) throw Error('Unclassified component ' + name);
  const dependencies = [
    ...new Set([
      ...(usageImports.get(name) ?? []),
      ...[...source.matchAll(/from ['"]\.\/([\w-]+)['"]/g)].map((m) => m[1]),
    ]),
  ];
  const [guidance, example] = recipes[name] ?? [];
  if (!guidance || !example) throw Error('Missing recipe for ' + name);
  const group = groups[name];
  const related = [
    ...new Set([...example.matchAll(/<([A-Z]\w*)/g)].map((m) => m[1]).filter((tag) => tag !== symbol)),
  ];
  const collection = ['items', 'groups', 'options', 'columns', 'data'].find((k) => k in props);
  const slots = Object.keys(props).filter((k) => /ReactNode|ReactElement/.test(props[k].type));
  const imports = Object.fromEntries(
    [symbol, ...related].map((tag) => [tag, group?.parent === tag && tag !== 'ButtonGroup' ? symbol : tag]),
  );
  const composition = {
    guidance,
    related,
    imports,
    slots,
    ...(collection ? { collection } : {}),
    ...(group ? { group } : {}),
  };
  components[name] = {
    symbol,
    category,
    sizing: lookup(sizes, name) ?? 'hug',
    props,
    defaults,
    dependencies,
    example,
    composition,
  };
}
const save = (path, body) => writeFile(join(root, path), body + '\n');
await save('scripts/component-info.json', JSON.stringify(components, null, 2));
await save('scripts/cli-reference.json', JSON.stringify({ commands, options }, null, 2));
const usageFile = 'skills/zerone-library/references/component-usage.md';
const marker = '<!-- zerone-recipes:start -->';
const previous = await readFile(join(root, usageFile), 'utf8');
const usage = previous.split(marker)[0].trimEnd();
const lines = [
  usage,
  '',
  marker,
  '## Component recipes',
  '',
  'Both editions share these starting points. Import named exports from the installed path. Replace sample content and wire actions to the app. Group exports live in the item module except ButtonGroup, which has its own module.',
  '',
];
for (const {
  symbol,
  composition: { guidance, group },
  example,
} of Object.values(components)) {
  lines.push('### ' + symbol, '', guidance, '');
  if (group)
    lines.push(
      'For related siblings use ' +
        group.parent +
        ' with direct children. The group owns the default gap (' +
        group.gap +
        ').',
      '',
    );
  lines.push('```tsx', example, '```', '');
}
await save(usageFile, lines.join('\n') + '<!-- zerone-recipes:end -->');
const block = [
  '<!-- zerone-cli:start -->',
  '### CLI command index',
  '',
  ...commands.map(
    (c) =>
      '- `zerone ' +
      c.name +
      (c.args ? ' ' + c.args : '') +
      '` — ' +
      c.description +
      (c.options.length
        ? ' Options include ' + c.options.map((key) => '`--' + key + '`').join(', ') + '.'
        : ''),
  ),
  '',
  'Use `npx zerone <command> --help` for flags and examples. In an installed app, commands infer the saved edition unless switching. Use `--json` for inspection and dry runs. Use `--yes` for ordinary confirmations only.',
  '',
  'Keep `.zerone/install.json` in version control. Ignore `.zerone/backups/` in Git and exclude `.zerone/backups/**` from lint and TypeScript checks. Limit TypeScript includes to application sources where possible. Check `zerone doctor` after changes.',
  '<!-- zerone-cli:end -->',
].join('\n');
const file = 'skills/zerone-library/references/cli.md';
const anchor = '## Managed paths';
const text = await readFile(join(root, file), 'utf8');
const pos = text.indexOf(anchor);
if (pos < 0) throw Error('Missing anchor ' + anchor);
const next = text.includes('<!-- zerone-cli:start -->')
  ? text.replace(/<!-- zerone-cli:start -->[\s\S]*?<!-- zerone-cli:end -->/, block)
  : text.slice(0, pos) + block + '\n\n' + text.slice(pos);
if (next !== text) await writeFile(join(root, file), next);
