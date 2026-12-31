const fs = require('fs'),
  path = require('path'),
  { createHash } = require('node:crypto'),
  spawn = require('cross-spawn'),
  assert = require('assert/strict');
const { files: skillHashes } = require('./zerone-skill-baseline.json');
const pm = process.argv[2],
  runner = {
    npm: ['npx', '--no-install'],
    pnpm: ['pnpm', 'exec'],
    yarn: ['yarn'],
    bun: ['bun', 'run'],
  }[pm];
assert(runner, 'Choose npm, pnpm, yarn or bun');
const scratch = process.env.ZERONE_TEST_ROOT;
assert(
  scratch && fs.existsSync(path.join(scratch, 'test.npmrc')),
  'Run via check-registry.mjs',
);
process.chdir(scratch);
process.env.CODEX_HOME = path.join(scratch, 'codex');

function fixture(label) {
  const cwd = fs.mkdtempSync(path.join(scratch, pm + '-' + label + '-')),
    file = (p) => path.join(cwd, p);
  console.log(cwd);
  fs.copyFileSync('test.npmrc', file('.npmrc'));
  const env = { ...process.env };
  if (pm === 'npm') {
    // Only the project config points to the working registry. A staged
    // install that loses it must fail locally instead of hitting npm public.
    env.npm_config_userconfig = file('fallback.npmrc');
    fs.writeFileSync(env.npm_config_userconfig,
      '@zeronelibrary:registry=http://127.0.0.1:' + env.ZERONE_PORT + '/missing/\n');
  }
  if (label === 'standalone') {
    // Yarn dlx needs the scoped registry in its temporary home, too.
    Object.assign(env, {
      HOME: cwd,
      USERPROFILE: cwd,
      TMPDIR: cwd,
      TEMP: cwd,
      TMP: cwd,
      XDG_CACHE_HOME: file('cache'),
      npm_config_cache: file('npm-cache'),
    });
    if (pm === 'bun') env.BUN_INSTALL = file('bun');
  }
  if (pm === 'yarn') {
    fs.writeFileSync(
      file('.yarnrc.yml'),
      'nodeLinker: node-modules\nunsafeHttpWhitelist: ["127.0.0.1"]\nnpmScopes:\n  zeronelibrary:\n    npmRegistryServer: "http://127.0.0.1:' +
        process.env.ZERONE_PORT +
        '"\n',
    );
    if (label !== 'standalone') fs.writeFileSync(file('yarn.lock'), '');
  }
  function run(args) {
    console.log(args.join(' '));
    const r = spawn.sync(args[0], args.slice(1), {
      cwd,
      env,
      encoding: 'utf8',
      timeout: 90000,
    });
    if (r.error) throw r.error;
    if (r.status) {
      console.log(r.stdout.slice(-800), r.stderr.slice(-600));
    }
    assert.equal(r.status, 0);
    return r.stdout;
  }
  return { file, run };
}

const skillRoot = (id) =>
  (id === 'project' ? '' : '.' + id + '/') + 'skills/zerone-library/';

// Use the checkout's baseline so a stale CLI cannot validate its own files.
function checkSkill(file, id, custom) {
  for (const [name, expected] of Object.entries(skillHashes)) {
    if (id === 'project' && (name === 'LICENSE' || name.startsWith('assets/')))
      continue;
    const target = file(skillRoot(id) + name);
    const actual = fs.readFileSync(target, 'utf8');
    if (custom !== undefined && name === 'SKILL.md') {
      assert.equal(actual, custom, 'Local edit overwritten: ' + target);
    } else {
      const hash = createHash('sha256')
        .update(actual.replaceAll('\r\n', '\n'))
        .digest('hex');
      assert.equal(hash, expected, 'Unexpected Skill content: ' + target);
    }
  }
}

for (const ed of ['2.0-lite', '2.0']) {
  const { file, run } = fixture(ed);
  const cli = (...args) => run([...runner, 'zerone', ...args]);
  fs.writeFileSync(
    file('package.json'),
    JSON.stringify({
      name: 'rc-test',
      private: true,
      dependencies: {
        react: '19.3.1',
        'react-dom': '19.3.1',
        'lucide-react': '1.96.0',
      },
    }),
  );
  const add = [pm, pm === 'npm' ? 'i' : 'add', '-D'];
  const migrating = ed === '2.0';
  run([
    ...add,
    migrating
      ? (pm === 'yarn' ? 'zerone-library-source@' : '') +
        'file:../' +
        process.env.ZERONE_OLD_PACKAGE
      : '@zeronelibrary/cli@0.0.1',
  ]);
  if (!migrating)
    assert.equal(
      require(file('node_modules/@zeronelibrary/cli/package.json')).version,
      '0.0.1',
    );
  const dir = 'src/learning';
  cli(
    ...(ed === '2.0' ? ['init'] : ['add', 'button', 'modal']),
    '--edition',
    ed,
    '--path',
    dir,
    '--yes',
  );
  cli(
    ...(ed === '2.0' ? ['add', 'button', 'modal'] : ['add', 'avatar']),
    '--edition',
    ed,
    '--yes',
  );
  cli('list', '--edition', ed);
  cli('info', 'button', '--edition', ed);
  cli('status');
  cli('skill', 'install');
  cli('skill', 'install', 'claude');
  fs.writeFileSync(
    file('src/App.tsx'),
    'import {Modal} from "./learning/Modal";import {Button} from "./learning/Button";\nimport "./learning/zerone-tokens.css";\nimport "./learning/zerone-typography.css";\nexport default function App(){return <Modal title="Learn"><Button>Learn</Button></Modal>}',
  );
  cli('move', 'src/lms', '--yes');
  cli('token', 'rename', 'color/primary', 'to', 'color/ocean', '--yes');
  const css = file('src/lms/Button.css');
  fs.appendFileSync(css, '\n/* user edit */\n');
  const skill = file(skillRoot('agents') + 'SKILL.md');
  fs.appendFileSync(skill, '\nCustom instructions\n');
  const custom = fs.readFileSync(skill, 'utf8');
  fs.appendFileSync(
    file('src/lms/zerone-tokens.css'),
    '\n:root{--color-ocean-700:#365ba4;--font-family:Arial}\n',
  );
  if (migrating) {
    // Exercise the legacy entry point, then switch packages without touching copied files.
    cli('status');
    run([pm, pm === 'npm' ? 'uninstall' : 'remove', 'zerone-library-source']);
    run([...add, '@zeronelibrary/cli']);
    const deps = JSON.parse(
      fs.readFileSync(file('package.json')),
    ).devDependencies;
    assert(deps['@zeronelibrary/cli'] && !deps['zerone-library-source']);
  }
  const targets = migrating
    ? ['project', 'agents', 'claude']
    : ['agents', 'claude'];
  if (!migrating) {
    for (const id of targets) {
      assert.match(
        fs.readFileSync(
          file(skillRoot(id) + 'references/components.md'),
          'utf8',
        ),
        /Previous component reference for the registry rehearsal/,
      );
    }
  }
  // Check the first upgrade and an idempotent rerun.
  for (let pass = 0; pass < 2; pass++) {
    if (pass === 0) cli('upgrade', '--yes');
    else {
      const report = JSON.parse(cli('upgrade', '--yes', '--json'));
      assert.equal(report.summary.complete, false);
      assert(report.skipped.includes('src/lms/Button.css'));
    }
    const status = JSON.parse(cli('status', '--json'));
    assert.equal(status.source.release, 'v' + process.env.ZERONE_VERSION);
    assert.equal(status.packageManager, pm);
    assert.deepEqual(
      status.skills.map((s) => s.id).sort(),
      [...targets].sort(),
    );
    for (const { id, different } of status.skills) {
      const edited = id === 'agents';
      assert.deepEqual(
        different,
        edited ? ['SKILL.md'] : [],
        'Unexpected Skill changes: ' + id,
      );
      checkSkill(file, id, edited ? custom : undefined);
    }
  }
  assert.match(fs.readFileSync(css, 'utf8'), /user edit/);
  assert.match(
    fs.readFileSync(file('src/lms/zerone-tokens.css'), 'utf8'),
    /--color-ocean-700:#365ba4;--font-family:Arial/,
  );
  cli('doctor');
  const audit = JSON.parse(cli('doctor', '--ui', '--json'));
  assert(!audit.findings.some(f => f.code === 'backups'));
  assert.equal(audit.skills.find(s => s.id === 'agents').status, 'edited');
  assert(audit.ui.scanned >= 1 && audit.ui.skipped === 0);
  assert.equal(audit.findings.filter(f => f.code.startsWith('ui-')).length, 0);
  cli('prune');
  cli('prune', '--apply', '--yes');
  assert(fs.existsSync(file('src/lms/Button.tsx')));
  assert.match(fs.readFileSync(css, 'utf8'), /user edit/);
  assert(fs.existsSync(file('src/lms/CloseButton.tsx')));
  cli('prune', 'undo', '--yes');
  assert(fs.existsSync(file('src/lms/Modal.tsx')));
  assert(fs.existsSync(file('src/lms/CloseButton.tsx')));
  // Remove only the duplicate overrides introduced by this fixture above.
  // The packaged command must work at the moved path with the renamed group.
  const palette = file('src/lms/zerone-tokens.css');
  fs.writeFileSync(palette, fs.readFileSync(palette, 'utf8').replace(
    ':root{--color-ocean-700:#365ba4;--font-family:Arial}', ''));
  const theme = JSON.parse(cli('theme','set','--color','006B5F','--font','Inter','--yes','--json'));
  assert(theme.updated.includes('src/lms/zerone-tokens.css'));
  assert.match(fs.readFileSync(palette, 'utf8'), /--color-ocean-700:\s*#006B5F/);
  require('esbuild').buildSync({
    entryPoints: [file('src/App.tsx')],
    bundle: true,
    format: 'esm',
    write: false,
    outdir: file('dist'),
    jsx: 'automatic',
    external: ['/assets/*'],
  });
  console.log('PASS', pm, ed);
}

// Standalone skills include both editions and must work without a project CLI.
const { file, run } = fixture('standalone');
const standalone = {
  npm: ['npx', '-y'],
  pnpm: ['pnpm', 'dlx'],
  // Keep Yarn's install progress out of the CLI's JSON on stdout.
  yarn: ['yarn', 'dlx', '--quiet'],
  bun: ['bun', 'x'],
}[pm];
const tag =
  pm === 'bun' && process.platform === 'win32'
    ? process.env.ZERONE_BUN_TAG
    : 'latest';
const prefix = [...standalone, '@zeronelibrary/cli@' + tag, 'skill'];
for (const id of ['agents', 'claude']) {
  const target = id === 'claude' ? ['claude'] : [];
  run([...prefix, 'install', ...target]);
  checkSkill(file, id);
  const entry = file(skillRoot(id) + 'SKILL.md');
  const custom = fs.readFileSync(entry, 'utf8') + '\nLocal instructions\n';
  fs.writeFileSync(entry, custom);
  // A successful exit alone would also accept a skipped or cancelled update.
  fs.unlinkSync(file(skillRoot(id) + 'references/components.md'));
  const report = JSON.parse(run([...prefix, 'update', ...target, '--yes', '--json']));
  assert.equal(report.summary.complete, false);
  assert(report.skipped.includes(skillRoot(id) + 'SKILL.md'));
  assert(report.updated.includes(skillRoot(id) + 'references/components.md'));
  checkSkill(file, id, custom);
  assert(!fs.existsSync(file('package.json')));
  assert(!fs.existsSync(file('node_modules/@zeronelibrary/cli')));
  console.log('PASS', pm, 'standalone', id);
}
