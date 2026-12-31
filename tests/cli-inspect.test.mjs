import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { commands, options, help } from '../scripts/zerone-commands.mjs';
import reference from '../scripts/cli-reference.json' with { type: 'json' };

const cli = fileURLToPath(new URL('../scripts/zerone.mjs', import.meta.url));
async function fixture(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'zerone-cli-check-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  await writeFile(
    join(cwd, 'package.json'),
    JSON.stringify({
      devDependencies: { 'zerone-library-source': 'file:../source', 'lucide-react': '1.96.0' },
    }),
  );
  function run(command, status = 0) {
    const p = spawnSync(process.execPath, [cli, ...command.split(' ')], {
      cwd,
      encoding: 'utf8',
      input: '',
      timeout: 15000,
      env: { ...process.env, CODEX_HOME: join(cwd, 'no-skill') },
    });
    assert.equal(p.status, status, command + ' ' + (p.stderr || p.stdout).slice(0, 250));
    return command.includes('--json') ? JSON.parse(p.stdout) : p.stdout;
  }
  return { cwd, run };
}

test('README points to Zerone Dev without duplicating the reference', async () => {
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  for (const page of ['develop', 'cli']) assert.ok(readme.includes('https://dev.zeronelibrary.space/' + page + '/'));
  assert.doesNotMatch(readme, /Component sizing in both editions|CLI command index|<!-- zerone-cli:start -->/);
});

test('generated CLI reference matches flags, help and skill', async () => {
  assert.deepEqual(reference, { commands, options });
  const skill = await readFile(new URL('../skills/zerone-library/references/cli.md', import.meta.url), 'utf8');
  for (const item of commands) {
    assert.ok(skill.includes(item.description));
    for (const key of item.options) assert.ok(help(item).includes('--' + key));
  }
});

test('first install previews do not write even the project lock or install dependencies', async (t) => {
  const { cwd, run } = await fixture(t);
  for (const cmd of ['init', 'add button']) {
    const data = run(cmd + ' --edition 2.0-lite --path src/academy --dry-run --json');
    assert.ok(data.changes.some((x) => x.path === 'src/academy/Button.tsx' && x.action === 'add'));
  }
  assert.equal(run('add button --yes --json', 1).ok, false);
  assert.equal(run('info unknown --edition 2.0 --json', 1).ok, false);
  assert.deepEqual(await readdir(cwd), ['package.json']);
});

test('discovery and safe updates follow the project edition, token names and custom folder', async (t) => {
  const { cwd, run } = await fixture(t);
  run('add button --edition 2.0-lite --path src/ui -y');
  assert.ok(
    run('list --search side --category navigation --json').components.some((c) => c.name === 'sidebar'),
  );
  const info = run('info button --json');
  assert.equal(info.edition, '2.0-lite');
  assert.equal(info.component.defaults.size, "'small'");
  assert.ok(info.component.dependencies.includes('Icon'));
  run('token rename color/primary to color/academy --yes');
  assert.ok(run('token group list --search academy --json').groups.length);
  assert.ok(run('token list --group color/academy --json').tokens.length);
  assert.equal(run('token list --group color/primary --json').tokens.length, 0);
  const style = join(cwd, 'src/ui/Button.css');
  await writeFile(style, '/* local */');
  const status = run('status --json');
  assert.equal(status.source.type, 'local');
  assert.ok(status.modifiedFiles.includes('src/ui/Button.css'));
  assert.deepEqual(run('update --all --dry-run --json').skipped, ['src/ui/Button.css']);
  run('update --all --yes');
  run('update --all --yes --overwrite', 1);
  assert.equal(await readFile(style, 'utf8'), '/* local */');
  assert.ok(run('doctor --json', 1).findings.some((f) => f.code === 'local-edit'));
  assert.ok(!run('prune').includes('Remove token'));
  assert.ok(run('prune --verbose --json').tokens.length > 0);
  assert.match(await readFile(join(cwd, '.zerone/.gitignore'), 'utf8'), /backups/);
});

for (const edition of ['2.0', '2.0-lite']) {
  test(`full ${edition} token rename preserves project and standalone skills across updates`, async (t) => {
    const { cwd, run } = await fixture(t);
    run(`init --edition ${edition} --path src/learning-ui --yes`);
    run('skill install');
    run('skill install claude');
    const doc = join(cwd, 'README.md');
    await writeFile(doc, 'Use var(--color-primary-600)');
    const rename = 'token rename color/primary to color/academy';
    const preview = run(rename + ' --dry-run --json');
    assert.ok(preview.files.includes('src/learning-ui/zerone-tokens.css'));
    assert.deepEqual(preview.files.filter((path) => path.includes('skills/zerone-library/')), []);
    assert.doesNotMatch(run(rename + ' --yes'), /skills\/zerone-library\//);
    assert.equal(await readFile(doc, 'utf8'), 'Use var(--color-academy-600)');
    assert.match(await readFile(join(cwd, 'src/learning-ui/zerone-tokens.css'), 'utf8'), /--color-academy-600:/);
    assert.match(run('update --all --yes'), /No files to update/);
    const report = run('status --json');
    assert.deepEqual(report.skills.map((s) => s.id).sort(), ['agents', 'claude', 'project']);
    for (const skill of report.skills) assert.deepEqual(skill.different, [], skill.id);
    assert.deepEqual(report.modifiedFiles, []);
  });
}

test('doctor flags missing imports, skill drift and reversed stylesheet order', async (t) => {
  const { cwd, run } = await fixture(t);
  run('add button --edition 2.0 --yes');
  run('skill install');
  await writeFile(join(cwd, '.agents/skills/zerone-library/SKILL.md'), 'changed');
  await writeFile(
    join(cwd, 'src/App.tsx'),
    "import './zerone/zerone-typography.css';\nimport './zerone/zerone-tokens.css';\nimport './zerone/Missing';",
  );
  const issues = run('doctor --json', 1).findings.map((x) => x.code);
  for (const code of ['skill-mismatch', 'order', 'import', 'dependency'])
    assert.ok(issues.includes(code), code);
});

for (const edition of ['2.0', '2.0-lite']) test('doctor --ui and group hints in ' + edition, async t => {
  const {cwd,run} = await fixture(t);
  const added = run('add accordion selection-controls button-group --path src/ui --edition '+edition+' -y');
  assert.match(added,/AccordionGroup/);
  assert.match(added,/SelectionGroup/);
  const info=run('info accordion --json').component;
  assert.equal(info.composition.group.gap,'--space-gap-16');
  assert.ok(info.composition.group.options.includes('expandHitArea'));
  assert.match(info.example,/<AccordionGroup expandHitArea>/);
  const app=join(cwd,'src','App.tsx');
  const source=`import {Accordion as FAQ} from "./ui/Accordion";
import {SelectionGroup} from "./ui/SelectionControls";
import {Button} from "./ui/Button";
const demo = <section>
<div>{rows.map(q=><FAQ title={q}/>)}</div>
<div><Button>One</Button><Button>Two</Button></div>
<SelectionGroup/>
<input type="date"/>
</section>;`;
  await writeFile(app,source);
  const ordinary=run('doctor --json',1);
  assert.equal(ordinary.ui,undefined);
  const report=run('doctor --ui --json',1);
  assert.equal(report.ui.scanned,1);
  assert.equal(report.ui.skipped,0);
  assert.equal(report.errors,ordinary.errors+1);
  assert.equal(report.warnings,ordinary.warnings+1);
  assert.equal(report.suggestions,2);
  assert.equal(report.findings.find(f=>f.code==='ui-group-accordion').line,5);
  assert.equal(await readFile(app,'utf8'),source);
  assert.match(run('doctor --ui',1),/SUGGESTION.*ui-native-date/);
});
