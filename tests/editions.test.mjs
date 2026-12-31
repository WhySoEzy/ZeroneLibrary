import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import * as lucide from 'lucide-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const versions = ['2.0', '2.0-lite'];
const directory = version => fileURLToPath(new URL(`../editions/${version}/`, import.meta.url));
const componentToken = /--component-[\w-]+\s*:/;
const componentReference = /var\(\s*--component-/;
const globalTokenRule = /(?:^|[\s}])\s*:root(?:\[data-theme="dark"\]|:not\(\[data-theme\]\))?\s*\{/;

async function loadIconFixture(version, contents, dev) {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: directory(version), loader: 'tsx' },
    loader: { '.css': 'empty' },
    bundle: true, write: false, jsx: 'automatic', platform: 'node', format: 'cjs',
    external: ['react', 'lucide-react'], define: { 'import.meta.env': JSON.stringify({ DEV: dev }) },
  });
  const module = { exports: {} };
  const warnings = [];
  new Function('module', 'exports', 'require', 'console', outputFiles[0].text)(
    module, module.exports, require, { warn: message => warnings.push(message) },
  );
  return { ...module.exports, warnings };
}

for (const version of versions) {
  test(`${version} scopes inverse notification colors to the requested icons`, async () => {
    const { Icon, ComboField, TextInput, Toast } = await loadIconFixture(version, `
      export { Icon } from './Icon';
      export { ComboField } from './ComboField';
      export { TextInput } from './TextInput';
      export { Toast } from './Toast';
    `, false);
    const render = (component, props) => renderToStaticMarkup(createElement(component, props));
    for (const name of ['info', 'success', 'warning', 'error']) {
      assert.ok(render(Icon, { name }).includes('var(--icon-status-' + name + '-primary)'));
      assert.match(render(Icon, { name, inverse: true }), /zr-status-icon-inverse/);
    }
    assert.doesNotMatch(render(Icon, { name: 'search', inverse: true }), /zr-status-icon-inverse/);
    assert.match(render(Toast, { tone: 'info' }), /zr-status-icon-inverse/);
    for (const field of [ComboField, TextInput]) {
      assert.match(render(field, { label: 'Name', prefix: 'A', status: 'success' }), /zr-status-icon-inverse/);
    }
  });

  test(`${version} renders the actual Lucide geometry for every built-in alias`, async () => {
    const root = directory(version);
    // Expose the private map only in this test, so new aliases are covered automatically.
    const source = await readFile(join(root, 'Icon.tsx'), 'utf8');
    const { Icon, standardIcons, warnings } = await loadIconFixture(
      version, source + '\nexport { standardIcons };', true,
    );
    for (const alias of ['uploadCancel', 'modalClose', 'drawerClose', 'close', 'closeSmall']) {
      assert.equal(standardIcons[alias], 'X', alias);
    }
    const geometry = (component, props) =>
      renderToStaticMarkup(createElement(component, props)).match(/<svg[^>]*>(.+)<\/svg>/s)[1];
    for (const [alias, name] of Object.entries(standardIcons)) {
      assert.ok(Object.hasOwn(lucide, name), `${alias} references unknown icon ${name}`);
      assert.equal(geometry(Icon, { name: alias }), geometry(lucide[name], {}), `${alias} → ${name}`);
    }
    assert.deepEqual(warnings, []);
  });

  test(`${version} warns once for missing icons in development only`, async () => {
    for (const dev of [true, false]) {
      const { LucideIconBase, LucideIcon, warnings } = await loadIconFixture(
        version,
        "export { LucideIconBase } from './LucideIconBase'; export { LucideIcon } from './LucideIcon';",
        dev,
      );
      for (let i = 0; i < 2; i++) {
        const icon = createElement(LucideIconBase, { name: 'MissingStatic', iconAlias: 'sample', size: 20 });
        assert.match(renderToStaticMarkup(icon), /<circle /);
        assert.match(renderToStaticMarkup(createElement(LucideIcon, { name: 'MissingDynamic' })), /<circle /);
      }
      assert.equal(warnings.length, dev ? 2 : 0);
      if (dev) {
        assert.match(warnings[0], /MissingStatic.*sample.*Circle/);
        assert.match(warnings[1], /MissingDynamic.*Circle/);
      }
    }
  });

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
      if (!name.startsWith('zerone-')) {
        const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, selector] of rules.matchAll(/([^{}]+)\{/g)) {
          for (const [, cls] of selector.matchAll(/\.([a-zA-Z_][\w-]*)/g)) {
            assert.match(cls, /^zr-(?!zr-)[a-z]/, name + ': .' + cls);
          }
        }
      }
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
        contents: ['Button', 'TextInput', 'Dropdown', 'Dropzone', 'Icon', 'Loading', 'LucideIcon',
          'FileAttachment', 'ExportButton', 'CountryFlag', 'LanguageSwitcher', 'TableCell', 'Tag', 'Toast',
          'TextArea', 'DateField', 'DatePicker', 'ComboField', 'PIN', 'InputStepper', 'SearchBar']
          .map(name => `export { ${name} } from './${name}';`).join("\n"),
        resolveDir: root,
      },
      bundle: true,
      write: false,
      jsx: 'automatic',
      platform: 'node',
      format: 'cjs',
      define: { 'import.meta.env': 'undefined' },
      loader: { '.css': 'empty' },
      external: ['react', 'react-dom'],
    });
    const module = { exports: {} };
    new Function('module', 'exports', 'require', outputFiles[0].text)(module, module.exports, require);
    const { Button, TextInput, Dropdown, Dropzone, Icon, Loading, LucideIcon } = module.exports;
    for (const name of ['TextArea', 'DateField', 'DatePicker', 'ComboField', 'PIN', 'InputStepper', 'SearchBar']) {
      const props = name.startsWith('Date') ? { label: 'Date', range: true }
        : name === 'ComboField' ? { label: 'Phone', prefix: '+84' }
        : name === 'TextArea' ? { label: 'Notes' } : {};
      const render = extra => renderToStaticMarkup(createElement(module.exports[name], { ...props, ...extra }));
      assert.doesNotMatch(render({}), /data-inverse/, name);
      assert.match(render({ inverse: true }), /data-inverse="true"/, name);
      assert.match(render({ inverse: true, disabled: true }), /disabled=""/, name);
      if (name === 'SearchBar') {
        assert.match(render({ status: 'error' }), /aria-invalid="true"/);
        assert.match(render({ status: 'success' }), /data-status="success"/);
      }
      if (name === 'DatePicker') continue;
      const css = await readFile(join(root, name + '.css'), 'utf8');
      for (const state of ['default', 'hover', 'disable']) {
        const token = version === '2.0' ? '--component-input-background-inverse-' + state : '--bg-surface-primary';
        assert.ok(css.includes('var(' + token), name);
      }
    }
    for (const name of ['TextInput', 'TextArea', 'ComboField', 'DateField', 'PIN', 'InputStepper', 'Dropdown', 'SearchBar']) {
      const css = await readFile(join(root, name + '.css'), 'utf8');
      const full = version === '2.0';
      const focus = full ? '--component-input-border-focus' : '--border-brand-primary';
      assert.ok(css.includes('0.125rem solid var(' + focus) || css.includes('0.125rem var(' + focus), name);
      if (name === 'InputStepper') continue;
      for (const state of name === 'TextArea' ? ['error'] : ['error', 'success']) {
        const token = full ? '--component-input-border-' + state : '--border-status-' + state + '-primary';
        const lines = css.split('\n').filter(line => line.includes('var(' + token));
        assert.ok(lines.length && lines.every(line => /0\.0625rem (solid )?var/.test(line)), name + ' ' + state);
      }
      if (full && ['ComboField', 'PIN'].includes(name)) {
        if (name === 'ComboField') {
          assert.match(css, /\.zr-combo-help\s*\{[^}]*color: var\(--component-input-text-unfill\)/);
        } else {
          assert.match(css, /\.zr-pin-help\s*\{[^}]*color: var\(--text-base-secondary\)/);
        }
        assert.match(css, /color: var\(--component-input-text-disable\)/);
      }
    }
    const close = renderToStaticMarkup(createElement(Icon, { name: 'close' }));
    assert.match(close, /data-lucide-name="X" data-z-icon="close"/);
    assert.doesNotMatch(close, /\/assets\/lucide\//);
    assert.match(close, /stroke="currentColor" stroke-width="1\.5"/);
    assert.doesNotMatch(close, /matrix\(/);
    const alarm = renderToStaticMarkup(createElement(LucideIcon, { name: 'AlarmClockPlus', size: 24, originalGeometry: true }));
    assert.match(alarm, /width="24" height="24"[^>]*stroke-width="1\.5"/);
    assert.match(alarm, /<circle cx="12" cy="13" r="8"/);
    assert.doesNotMatch(alarm, /matrix\(/);
    const staticIcons = await build({
      absWorkingDir: root,
      stdin: {
        contents: `import { Download } from 'lucide-react';
          export { Dropdown } from './Dropdown';
          import { ZeroneIcon } from './LucideIconBase';
          export const example = <ZeroneIcon icon={Download} size={24} />;`,
        resolveDir: root,
        loader: 'tsx',
      },
      bundle: true, write: false, minify: true, jsx: 'automatic', format: 'esm',
      external: ['react', 'react-dom'], loader: { '.css': 'empty' },
      metafile: true,
    });
    const inputs = Object.keys(staticIcons.metafile.inputs);
    assert.ok(inputs.some(path => /lucide-react.*download/.test(path)), 'static Download import included');
    assert.ok(!inputs.some(path => /LucideIconData\.tsx|\/LucideIcon\.tsx/.test(path)), 'legacy catalog is excluded');
    const iconBytes = staticIcons.outputFiles[0].contents.length;
    assert.ok(iconBytes < 250_000, `Default Dropdown and named icon should stay small: ${iconBytes} bytes`);
    const success = renderToStaticMarkup(createElement(Icon, { name: 'success' }));
    assert.match(success, /data-z-icon="success".*<path/s);
    assert.match(success, /data-lucide-name="CircleCheck"/);
    const renderAsset = (name, props) => renderToStaticMarkup(createElement(module.exports[name], props));
    const artwork = new Set();
    for (const [fileIcon, color] of Object.entries({
      docs: 'blue-600', excel: 'green-800', word: 'blue-800', pdf: 'red-700', ppt: 'orange-700',
    })) {
      const file = renderAsset('FileAttachment', { type: 'large', fileIcon });
      const button = renderAsset('ExportButton', { fileIcon });
      const svg = file.match(/<svg viewBox="0 0 36 36"[^>]*>.*?<\/svg>/s)?.[0];
      assert.ok(svg?.includes("var(--color-" + color + ")"), fileIcon);
      assert.ok(button.includes(svg), "Shared artwork for " + fileIcon);
      artwork.add(svg);
    }
    assert.equal(artwork.size, 5);
    const empty = decodeURIComponent(renderAsset('Dropdown', { display: 'list', options: [], label: 'Options' }));
    assert.match(empty, /#888994/);
    assert.doesNotMatch(empty, /#5D72DB|#6880F6/i);
    const flags = renderAsset('LanguageSwitcher', { variant: 'icon' });
    for (const country of ['vn', 'us']) {
      const src = renderAsset('CountryFlag', { country }).match(/src="([^"]+)"/)[1];
      assert.ok(src.startsWith('data:image/svg+xml,') && flags.includes(src), country);
    }
    assert.match(renderAsset('Dropzone', { zoneType: '3' }), /zr-dropzone-picture[^>]+data:image\/svg\+xml/);
    const placeholder = '/assets/zerone/components-tu/image-placeholder.png';
    for (const type of ['image', 'image-description']) {
      const cell = renderAsset('TableCell', { type });
      assert.ok(cell.includes(placeholder));
      assert.match(cell, /data-shape="circle" data-size="40"/);
      assert.match(renderAsset('TableCell', { type, imageSrc: '/custom.png' }), /src="\/custom.png"/);
    }
    for (const pill of [false, true]) {
      const tag = renderAsset('Tag', { image: true, pill });
      assert.ok(tag.includes(placeholder));
      assert.ok(tag.includes('data-shape="' + (pill ? 'circle' : 'square') + '" data-size="20"'));
    }
    assert.doesNotMatch(renderAsset('Tag', {}), /<img/);
    assert.match(renderAsset('Tag', { image: '/custom.png' }), /src="\/custom.png"/);
    assert.match(renderAsset('Toast', { tone: 'error' }), /data-lucide-name="TriangleAlert"/);
    const largeSpinner = renderToStaticMarkup(createElement(Loading, { size: 'xl' }));
    assert.match(largeSpinner, /<svg width="52" height="52"[^>]*aria-hidden="true"[^>]*>.*<circle[^>]*>.*<path/s);
    assert.match(renderToStaticMarkup(createElement(Button, { disabled: true }, 'Continue')), /<button[^>]*disabled[^>]*>Continue<\/button>/);
    for (const props of [{}, { href: '/checkout' }]) {
      const html = renderToStaticMarkup(createElement(Button, { ...props, className: 'checkout-submit' }, 'Pay'));
      assert.match(html, /class="zr-button checkout-submit"/);
    }
    assert.match(renderToStaticMarkup(createElement(TextInput, { label: 'Email' })), /<label[^>]*>.*Email.*<\/label>/);
    assert.match(renderToStaticMarkup(createElement(Dropdown, { options: [] })), /class="zr-dropdown[ "]/);
    assert.match(renderToStaticMarkup(createElement(Dropzone, { device: 'mobile' })), /data-device="mobile"/);
    assert.doesNotMatch(renderToStaticMarkup(createElement(Dropzone, { zoneType: '2', device: 'mobile' })), /data-device=/);
    const dropzoneStyles = await readFile(join(root, 'Dropzone.css'), 'utf8');
    assert.match(dropzoneStyles, /\.zr-dropzone\[data-variant="dropzone"\]\s*\{[^}]*width:\s*100%/);
    assert.doesNotMatch(dropzoneStyles, /^\s*width:\s*(?:21\.4375|29\.5|45)rem/m);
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

for (const edition of ['2.0', '2.0-lite']) {
  test(edition + ' ships standalone component CSS without preview selectors or duplicate definitions', async () => {
    const dir = directory(edition);
    const names = await readdir(dir);
    assert.ok(!names.includes('Button.profile.css'));
    const animations = new Set();
    for (const name of names.filter(name => name.endsWith('.css') && !name.startsWith('zerone-'))) {
      const css = await readFile(join(dir, name), 'utf8');
      assert.doesNotMatch(css, /data-demo-state|var\((--[\w-]+),\s*var\(\1\)\)/, name);
      for (const [, animation] of css.matchAll(/@keyframes\s+([\w-]+)/g)) {
        assert.match(animation, /^zr-/, name);
        assert.ok(!animations.has(animation), animation);
        animations.add(animation);
      }
      const rules = new Set();
      for (const [selector] of css.matchAll(/^(?:\.zr-|:is\()[^{}]+(?=\{)/gm)) {
        const key = selector.trim();
        assert.ok(!rules.has(key), name + ' repeats ' + key);
        rules.add(key);
      }
    }
    const sheet = await readFile(join(dir, 'BottomSheet.css'), 'utf8');
    assert.doesNotMatch(sheet, /^\.zr-skeleton\b/m);
    const button = await readFile(join(dir, 'Button.css'), 'utf8');
    assert.doesNotMatch(button, /^\.zr-button(?:\[|:(?!where\())/m);
  });
}
