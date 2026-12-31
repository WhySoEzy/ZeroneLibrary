import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import manifest from '../package.json' with { type: 'json' };

const root = mkdtempSync(join(tmpdir(), 'zerone-registry-test-'));
const name = '@zeronelibrary/cli';
const previous = '0.0.1';
const latest = manifest.version;
const server = createServer();
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const npm = (...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd: root,
  });
try {
  assert(previous !== latest);
  execFileSync(process.execPath, ['scripts/pack-cli.mjs', root], {
    stdio: 'inherit',
  });
  const legacy = JSON.parse(
    execFileSync(process.execPath, [
      process.env.npm_execpath,
      'pack',
      '--json',
      '--ignore-scripts',
      '--pack-destination',
      root,
    ]),
  )[0].filename;
  const archive = 'zeronelibrary-cli-' + latest + '.tgz';
  execFileSync('tar', ['-xzf', archive], { cwd: root });
  const pkg = json(join(root, 'package/package.json'));
  assert.equal(pkg.name, name);
  assert(
    !pkg.private && !pkg.scripts && pkg.bin.zerone === 'scripts/zerone.mjs',
  );
  // Keep the current CLI logic but require upgrade to replace a real Skill file.
  writeFileSync(
    join(root, 'package/skills/zerone-library/references/components.md'),
    'Previous component reference for the registry rehearsal.\n',
  );
  writeFileSync(
    join(root, 'package/package.json'),
    JSON.stringify({ ...pkg, version: previous }),
  );
  npm('pack', './package', '--ignore-scripts', '--silent');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const url = 'http://127.0.0.1:' + port;
  const files = new Map();
  const versions = {};
  const time = {};
  for (const version of [previous, latest]) {
    const file = 'zeronelibrary-cli-' + version + '.tgz';
    const data = readFileSync(join(root, file));
    const path = '/' + name + '/-/cli-' + version + '.tgz';
    files.set(path, data);
    time[version] = '2022-01-01T00:00:00Z';
    versions[version] = {
      ...pkg,
      version,
      dist: {
        tarball: url + path,
        integrity:
          'sha512-' + createHash('sha512').update(data).digest('base64'),
      },
    };
  }
  // bunx on Windows can reuse a global executable by package + tag, even
  // across registries. Give this local build a content-specific alias.
  const bunTag =
    'local-' +
    createHash('sha256')
      .update(readFileSync(join(root, archive)))
      .digest('hex')
      .slice(0, 16);
  const tags = { latest, [bunTag]: latest };
  server.on('request', (req, res) => {
    const path = req.url.split('?')[0].replace(/%2f/gi, '/');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405);
      return res.end();
    }
    if (files.has(path)) {
      res.setHeader('content-type', 'application/octet-stream');
      return res.end(files.get(path));
    }
    if (path !== '/' + name) {
      res.writeHead(404);
      return res.end('{}');
    }
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ name, versions, time, 'dist-tags': tags }));
  });
  const config = join(root, 'test.npmrc');
  writeFileSync(
    config,
    '@zeronelibrary:registry=' + url + '/\naudit=false\nfund=false\n',
  );
  const env = {
    ...process.env,
    ZERONE_OLD_PACKAGE: legacy,
    ZERONE_TEST_ROOT: root,
    ZERONE_PORT: String(port),
    ZERONE_VERSION: latest,
    ZERONE_BUN_TAG: bunTag,
    npm_config_userconfig: config,
    YARN_ENABLE_TELEMETRY: '0',
    YARN_ENABLE_GLOBAL_CACHE: 'false',
    // A project cache alone still reads Yarn's mirror for reused test versions.
    YARN_ENABLE_MIRROR: 'false',
    YARN_GLOBAL_FOLDER: join(root, 'yarn-global'),
    YARN_CACHE_FOLDER: join(root, 'yarn-cache'),
    BUN_INSTALL_CACHE_DIR: join(root, 'bun-cache'),
  };
  delete env.npm_config_local_prefix;
  const results = await Promise.all(
    (process.argv.length > 2
      ? process.argv.slice(2)
      : ['npm', 'pnpm', 'yarn', 'bun']
    ).map(
      (pm) =>
        new Promise((resolve) => {
          const child = spawn(
            process.execPath,
            ['scripts/check-registry-project.cjs', pm],
            { env, stdio: 'inherit' },
          );
          child.on('exit', (code) => resolve([pm, code]));
        }),
    ),
  );
  console.log(results);
  assert(results.every(([, code]) => code === 0));
} finally {
  server.close();
  rmSync(root, { recursive: true, force: true, maxRetries: 4 });
}
