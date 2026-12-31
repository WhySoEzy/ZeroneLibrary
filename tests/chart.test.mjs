import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

for (const edition of ['2.0', '2.0-lite']) {
  test(`${edition} Chart formats labels independently of plot geometry`, async (t) => {
    const { outputFiles } = await build({
      entryPoints: [`editions/${edition}/Chart.tsx`],
      loader: { '.css': 'empty' },
      bundle: true, write: false, jsx: 'automatic', platform: 'node', format: 'cjs',
      external: ['react'],
    });
    const mod = { exports: {} };
    new Function('module', 'exports', 'require', outputFiles[0].text)(
      mod, mod.exports, createRequire(import.meta.url),
    );
    const render = (props) => renderToStaticMarkup(createElement(mod.exports.Chart, props));
    const first = { label: 'Tue', value: 1 };
    const bar = { variant: 'bar', max: 3, data: [first] };
    await t.test('rounded label, full-precision fill and consistent accessible value', () => {
      const html = render(bar);
      assert.match(html, /aria-label="Tue: 33%"/);
      assert.match(html, /zr-chart-bar-value">33%/);
      assert.match(html, /height:33\.3333/);
      assert.match(render({ variant: 'radial', value: 66.666 }), />67%<\/strong>/);
      assert.match(render({ ...bar, max: 0 }), />1%<\/strong>/);
      assert.doesNotMatch(render({ ...bar, data: [{ ...first, value: NaN }] }), /NaN/);
    });
    await t.test('raw, formatter and explicit label precedence', () => {
      const valueFormatter = (value, item) => item.label + ' ' + value + ' box';
      assert.match(render({ ...bar, valueFormat: 'raw' }), />1<\/strong>/);
      assert.match(render({ ...bar, valueFormatter }), />Tue 1 box<\/strong>/);
      const labeled = { ...bar, valueFormatter, data: [{ ...first, valueLabel: 'datum' }] };
      assert.match(render(labeled), />datum<\/strong>/);
      assert.match(render({ ...labeled, valueLabel: 'chart' }), />chart<\/strong>/);
      assert.match(render({ ...bar, variant: 'tooltip', valueFormat: 'percent' }), />33%<\/strong>/);
      assert.doesNotMatch(render({ ...bar, barType: 'no-value' }), /zr-chart-bar-value/);
    });
    for (const variant of ['line', 'area']) {
      await t.test(variant + ' supports empty, single, constant and extreme signed series', () => {
        const empty = render({ variant, data: [] });
        assert.doesNotMatch(empty, /role="slider"/);
        assert.match(empty, /No chart data/);
        const one = render({ variant, data: [first], valueFormatter: (v) => v + ' box' });
        assert.match(one, /aria-valuetext="Tue: 1 box"/);
        assert.match(one, /zr-chart-point/);
        assert.match(one, /left:50%/);
        for (const values of [[0, 0], [-4, -4], [-Number.MAX_VALUE, 0, Number.MAX_VALUE]]) {
          const data = values.map((value, i) => ({ label: String(i), value }));
          const html = render({ variant, data, 'aria-label': 'Revenue' });
          assert.doesNotMatch(html, /NaN|Infinity/);
          assert.match(html, /role="slider" aria-label="Revenue"/);
          assert.equal(html.includes('fill-opacity="0.14"'), variant === 'area');
        }
      });
    }
  });
}
