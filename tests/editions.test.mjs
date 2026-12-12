import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const versions = ['2.0', '2.0-lite'];
const directory = version => fileURLToPath(new URL(`../editions/${version}/`, import.meta.url));
const componentToken = /--component-[\w-]+\s*:/;
const componentReference = /var\(\s*--component-/;
const globalTokenRule = /(?:^|[\s}])\s*:root(?:\[data-theme="dark"\]|:not\(\[data-theme\]\))?\s*\{/;

for (const version of versions) {
  test(`${version} bundles and renders as standalone React source`, async () => {
    const root = directory(version);
    const entries = (await readdir(root)).filter(name => /\.(tsx|css)$/.test(name));
    const tokens = await readFile(join(root, 'zerone-tokens.css'), 'utf8');
    assert.match(tokens, /\[data-theme="dark"\]/);
    assert.match(tokens, /prefers-color-scheme:\s*dark/);
    assert.match(tokens, /--font-family:\s*Inter;/);
    assert.doesNotMatch(tokens, /^\s*\/\* Font \/ family \*\/\s*(?=\/\*|})/m);
    assert.doesNotMatch(tokens, /\/\* Radius \/ (?:sharp|rounded-\d+|pill) \*\//);

    for (const name of entries.filter(name => name.endsWith('.css'))) {
      const css = name === 'zerone-tokens.css' ? tokens : await readFile(join(root, name), 'utf8');
      assert.doesNotMatch(css, /--(?:docs-)?font-family-stack\b/, name);
      if (name !== 'zerone-tokens.css') assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), globalTokenRule, name);
      if (version === '2.0-lite') {
        assert.doesNotMatch(css, componentToken, name);
        assert.doesNotMatch(css, componentReference, name);
      }
    }
    if (version === '2.0') assert.match(tokens, componentToken);

    await build({
      absWorkingDir: root,
      entryPoints: entries.map(name => ({
        in: name,
        out: name.endsWith('.css') ? `styles/${name.slice(0, -4)}` : `components/${name.slice(0, -4)}`,
      })),
      outdir: 'dist',
      bundle: true,
      write: false,
      jsx: 'automatic',
      format: 'esm',
      external: ['react', 'react-dom'],
      plugins: [{
        name: 'check-public-css-assets',
        setup(builder) {
          builder.onResolve({ filter: /^\/assets\// }, async ({ path }) => {
            await access(join(root, 'public', path));
            return { path, external: true };
          });
        },
      }],
    });

    const { outputFiles } = await build({
      absWorkingDir: root,
      stdin: {
        contents: "export { Button } from './Button'; export { TextInput } from './TextInput'; export { Dropdown } from './Dropdown'; export { Dropzone } from './Dropzone'; export { Icon } from './Icon'; export { Loading } from './Loading'; export { LucideIcon } from './LucideIcon';",
        resolveDir: root,
      },
      bundle: true,
      write: false,
      jsx: 'automatic',
      platform: 'node',
      format: 'cjs',
      loader: { '.css': 'empty' },
      external: ['react', 'react-dom'],
    });
    const module = { exports: {} };
    new Function('module', 'exports', 'require', outputFiles[0].text)(module, module.exports, require);
    const { Button, TextInput, Dropdown, Dropzone, Icon, Loading, LucideIcon } = module.exports;
    const close = renderToStaticMarkup(createElement(Icon, { name: 'close' }));
    assert.match(close, /data-lucide-name="X" data-z-icon="close"/);
    assert.doesNotMatch(close, /\/assets\/lucide\//);
    assert.match(close, /stroke="currentColor" stroke-width="1\.5"/);
    assert.doesNotMatch(close, /matrix\(/);
    const alarm = renderToStaticMarkup(createElement(LucideIcon, { name: 'AlarmClockPlus', size: 24, originalGeometry: true }));
    assert.match(alarm, /width="24" height="24"[^>]*stroke-width="1\.5"/);
    assert.match(alarm, /<circle cx="12" cy="13" r="8"/);
    assert.doesNotMatch(alarm, /matrix\(/);
    const success = renderToStaticMarkup(createElement(Icon, { name: 'success' }));
    assert.match(success, /data-z-icon="success".*<path/s);
    assert.doesNotMatch(success, /data-lucide-name/);
    const largeSpinner = renderToStaticMarkup(createElement(Loading, { size: 'xl' }));
    assert.match(largeSpinner, /<svg width="52" height="52"[^>]*aria-hidden="true"[^>]*>.*<circle[^>]*>.*<path/s);
    assert.match(renderToStaticMarkup(createElement(Button, { disabled: true }, 'Continue')), /<button[^>]*disabled[^>]*>Continue<\/button>/);
    assert.match(renderToStaticMarkup(createElement(TextInput, { label: 'Email' })), /<label[^>]*>.*Email.*<\/label>/);
    assert.match(renderToStaticMarkup(createElement(Dropdown, { options: [] })), /class="dropdown[ "]/);
    assert.match(renderToStaticMarkup(createElement(Dropzone, { device: 'mobile' })), /data-device="mobile"/);
    assert.doesNotMatch(renderToStaticMarkup(createElement(Dropzone, { zoneType: '2', device: 'mobile' })), /data-device=/);
    const dropzoneStyles = await readFile(join(root, 'Dropzone.css'), 'utf8');
    assert.match(dropzoneStyles, /\[data-device="mobile"\]\s*\{\s*width:\s*21\.4375rem/);
  });
}

test('both editions ship the same React modules', async () => {
  const [full, lite] = versions.map(directory);
  const modules = async root => (await readdir(root)).filter(name => name.endsWith('.tsx')).sort();
  const names = await modules(full);
  assert.deepEqual(await modules(lite), names);
  for (const name of names) {
    assert.deepEqual(await readFile(join(full, name)), await readFile(join(lite, name)), name);
  }
});
