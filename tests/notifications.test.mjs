import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { promisify } from 'node:util';
import { copyFile, mkdir, mkdtemp, writeFile, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cachedLatest, compareRelease, noticeLines, notificationEnabled } from '../scripts/zerone-notify.mjs';

async function sandbox(t) {
  const dir = await mkdtemp(join(tmpdir(), 'zerone-notify-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test('stable versions compare numerically and Git pins use verified commits', () => {
  const current = { tag: 'v1.9.9' };
  assert.equal(compareRelease(current, { tag: 'v1.10.0' }).available, true);
  for (const tag of ['v1.8.10', '1.9.9']) assert.equal(compareRelease(current, { tag }).available, false);
  for (const latest of [null, { tag: 'v2.0.0-beta' }]) assert.equal(compareRelease(current, latest).available, null);
  const latest = { tag: 'v1.1.1', commit: 'a'.repeat(40) };
  assert.equal(compareRelease(latest, latest).available, false);
  assert.equal(compareRelease({ tag: latest.tag }, latest).available, null);
  const info = compareRelease({ ...latest, commit: 'b'.repeat(40) }, latest);
  assert.equal(info.available, true);
  assert.match(noticeLines(info, 'pnpm exec', false).join(' '), /bbbbbbbb.*aaaaaaaa.*pnpm exec zerone upgrade/);
  for (const key of ['CI', 'ZERONE_NO_UPDATE_NOTIFIER', 'npm_config_offline']) {
    assert.equal(notificationEnabled({ [key]: '1' }), false);
  }
});

test('cache expires after 24 hours, handles corrupt data and offline checks', async t => {
  const file = join(await sandbox(t), 'cache.json');
  await writeFile(file, '{');
  let calls = 0;
  const lookup = async () => ({ tag: 'v1.2.' + ++calls, unrelated: 'secret' });
  assert.equal((await cachedLatest(file, lookup, 0)).tag, 'v1.2.1');
  assert.equal((await cachedLatest(file, lookup, 86399999)).tag, 'v1.2.1');
  assert.equal((await cachedLatest(file, lookup, 86400000)).tag, 'v1.2.2');
  assert.doesNotMatch(await readFile(file, 'utf8'), /secret/);
  assert.equal(await cachedLatest(file, async () => { throw Error('offline'); }, 172800000), null);
});

test('published npm build checks the stable registry tag, not GitHub', async t => {
  const dir = await sandbox(t);
  const cli = '@zeronelibrary/cli';
  await writeFile(join(dir, 'package.json'), JSON.stringify({ name: cli, version: '1.2.0' }));
  await mkdir(join(dir, 'scripts'));
  for (const file of ['zerone-notify.mjs', 'zerone-upgrade.mjs']) {
    await copyFile(new URL('../scripts/' + file, import.meta.url), join(dir, 'scripts', file));
  }
  const mod = await import(pathToFileURL(join(dir, 'scripts', 'zerone-notify.mjs')));
  const installed = mod.installedRelease({ dependencies: { [cli]: '^1.0.0' } });
  assert.equal(installed.tag, 'v1.2.0');
  const hits = [];
  const server = createServer((req, res) => {
    hits.push(decodeURIComponent(req.url));
    const version = req.url.startsWith('/second/') ? '1.13.0' : '1.12.0';
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({name:cli, 'dist-tags':{latest:version}, versions:{[version]:{name:cli,version}}}));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const env = { ...process.env, HOME:dir, USERPROFILE:dir, npm_config_registry:base + '/invalid/',
    npm_config_userconfig:join(dir,'empty.npmrc'), npm_config_cache:join(dir,'npm-cache') };
  const check = async scope => {
    await writeFile(join(dir,'.npmrc'), '@zeronelibrary:registry=' + base + '/' + scope + '/\n');
    const {stdout} = await promisify(execFile)(process.execPath, ['--input-type=module','-e',
      "import {cachedLatest} from './scripts/zerone-notify.mjs'; console.log(JSON.stringify(await cachedLatest()))"],
      {cwd:dir,env});
    return JSON.parse(stdout);
  };
  const latest = await check('first');
  assert.equal(mod.compareRelease(installed, latest).available, true);
  assert.equal((await check('first')).tag, 'v1.12.0');
  assert.equal((await check('second')).tag, 'v1.13.0');
  assert.deepEqual(hits, ['/first/' + cli, '/second/' + cli]);
});

for (const edition of ['2.0', '2.0-lite']) {
  test(edition + ' CLI terminal and status, public and offline checks', async t => {
    const cwd = await sandbox(t);
    const cli = fileURLToPath(new URL('../scripts/zerone.mjs', import.meta.url));
    const name = 'zerone-library-source';
    const spec = 'WhySoEzy/ZeroneLibrary#v1.1.1';
    await writeFile(join(cwd, 'package.json'), JSON.stringify({ devDependencies: { [name]: spec } }));
    const lock = JSON.stringify({ packages: { ['node_modules/' + name]: {
      resolved: 'git+https://github.com/WhySoEzy/ZeroneLibrary.git#' + 'a'.repeat(40),
    } } });
    await writeFile(join(cwd, 'package-lock.json'), lock);
    const mock = join(cwd, 'mock.mjs');
    await writeFile(mock, `
      Object.defineProperty(process.stdout, 'isTTY', { value: true });
      const mode = process.env.MODE;
      global.fetch = async url => {
        if (mode === 'offline') throw Error('offline');
        if (mode === 'public') return Response.redirect('https://github.com/WhySoEzy/ZeroneLibrary/releases/tag/v1.10.0');
        return new Response(null, {status:404});
      };
    `);
    function run(mode, args, extra = {}) {
      const home = join(cwd, mode);
      const p = spawnSync(process.execPath, ['--import', './mock.mjs', cli, ...args.split(' ')], {
        cwd, encoding: 'utf8', env: { ...process.env, MODE: mode, HOME: home, USERPROFILE: home,
          CI: '', GITHUB_ACTIONS: '', CONTINUOUS_INTEGRATION: '', NO_UPDATE_NOTIFIER: '',
          ZERONE_NO_UPDATE_NOTIFIER: '', npm_config_offline: '', ...extra },
      });
      assert.equal(p.status, 0, p.stderr);
      return p.stdout;
    }
    run('offline', 'add button --edition ' + edition);
    assert.match(run('public', 'status'), /Latest release: v1.10.0[\s\S]*Update available: Yes/);
    for (const mode of ['public', 'offline', 'missing']) {
      const report = JSON.parse(run(mode, 'status --json'));
      assert.equal(report.releaseCheck.available, mode === 'public' ? true : null);
      assert.equal(report.edition, edition);
    }
    for (const key of ['CI', 'ZERONE_NO_UPDATE_NOTIFIER']) {
      assert.doesNotMatch(run('public', 'status', { [key]: '1' }), /Update available/);
    }
    assert.equal(await readFile(join(cwd, 'package-lock.json'), 'utf8'), lock);
  });
}
