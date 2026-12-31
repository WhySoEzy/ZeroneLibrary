import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import catalog from '../scripts/component-info.json' with { type: 'json' };
import { recipes } from '../scripts/composition.mjs';
import { componentCatalog } from '../scripts/zerone-components.mjs';
import { readdirSync } from 'node:fs';

for (const edition of ['2.0', '2.0-lite'])
  test('typed recipes and catalog coverage ' + edition, () => {
    const dir = resolve('editions', edition);
    const names = [...componentCatalog(readdirSync(dir).map((n) => [null, 'src/zerone/' + n])).keys()];
    assert.deepEqual(names.sort(), Object.keys(recipes).sort());
    assert.deepEqual(names, Object.keys(catalog).sort());
    const skill = readFileSync('skills/zerone-library/references/component-usage.md', 'utf8');
    const src = new Map();
    for (const [key, { symbol, composition, example }] of Object.entries(catalog)) {
      assert.equal(example, recipes[key][1]);
      assert.ok(skill.includes(example));
      const imports = [symbol, ...composition.related].map((name) => {
        const file = composition.imports[name];
        return 'import {' + name + "} from './" + file + "';";
      });
      src.set(
        resolve(dir, key + '.recipe.tsx').replaceAll('\\', '/'),
        [...imports, 'export const demo = ' + example + ';'].join('\n'),
      );
    }
    const options = {
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      strict: true,
      skipLibCheck: true,
      noEmit: true,
    };
    const h = ts.createCompilerHost(options),
      read = h.readFile,
      exists = h.fileExists;
    h.readFile = (f) => src.get(f) ?? read(f);
    h.fileExists = (f) => src.has(f) || exists(f);
    const errors = ts.getPreEmitDiagnostics(ts.createProgram([...src.keys()], options, h));
    assert.equal(errors.length, 0, ts.formatDiagnostics(errors, h));
  });

import { auditUI } from '../scripts/zerone-ui.mjs';
test('UI audit respects application overrides, skips managed code and distinguishes native date fields', async () => {
  const app = `import {TextInput as Field} from './custom/TextInput';
import {Accordion as FAQ, AccordionGroup} from '@/custom/Accordion';
import * as Choices from './custom/SelectionControls';
import {Button} from './external/Button';
const ok = <main>
<AccordionGroup>{items.map(x=><FAQ title={x}/>)}</AccordionGroup>
<div data-zerone-custom><FAQ/><FAQ/></div>
<div><Button/><Button/></div>
<Field type="text"/>
<input type="date" data-zerone-custom/>
<Choices.SelectionGroup legend="Choose"><Choices.SelectionControls value="a"/><Choices.SelectionControls value="b"/></Choices.SelectionGroup>
</main>;`;
  const scan = (body) =>
    auditUI(
      new Map([
        ['src/home.tsx', body],
        ['src/custom/ignored.tsx', '<input type="date"/>'],
      ]),
      'src/custom',
    );
  assert.deepEqual(await scan(app), { scanned: 1, skipped: 0, findings: [] });
  const issues = await scan(
    app
      .replace('type="text"', 'type="date"')
      .replace('legend="Choose"', '')
      .replace('data-zerone-custom', ''),
  );
  assert.deepEqual(
    issues.findings.map((f) => f.code),
    ['ui-group-accordion', 'ui-native-date', 'ui-group-legend'],
  );
  const invalid = await scan('const a = <input');
  assert.equal(invalid.skipped, 1);
  assert.equal(invalid.findings[0].code, 'ui-parse');
});
