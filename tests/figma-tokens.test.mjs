import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { verifyFigmaTokens } from './figma-baseline.mjs';

for (const [edition, count] of [['2.0', 812], ['2.0-lite', 518]]) {
  test(edition + ' uses the Figma collections and resolves component token references', () => {
    const dir = new URL('../editions/' + edition + '/', import.meta.url);
    const read = name => readFileSync(new URL(name, dir), 'utf8');
    const tokens = read('zerone-tokens.css');
    const names = new Set([...tokens.matchAll(/^\s*(--[\w-]+):/gm)].map(m => m[1]));
    assert.equal(verifyFigmaTokens(edition), count);
    assert.equal(names.size, count);
    assert.match(tokens, /^:root\s*{\s*\/\* Typography \/ Font \/ family \*\/\s*--font-family:/);
    assert.doesNotMatch(tokens, /--text-status-error-helper:|--effect-shadow-(base-elevation-[12]|component-slider-handle):/);
    if (edition === '2.0') {
      assert.doesNotMatch(tokens, /--radius-base-/);
      assert.match(tokens, /--component-input-text-error: var\(--text-status-error-primary/);
      assert.match(read('Dropdown.css'), /data-placeholder[^{]+\{\s*color: var\(--component-input-text-unfill\)/);
      assert.match(read('Dropdown.css'), /\.zr-dropdown-trigger > svg\s*\{\s*color: var\(--component-input-icon-unfill\)/);
      assert.match(read('Dropdown.css'), /data-status="error"[^{}]+> svg\s*\{\s*color: var\(--component-input-icon-filled\)/);
      assert.match(read('SkeletonLoading.css'), /data-variant="button"[^{]+\{[^}]*border-radius: var\(--component-button-radiuscorner\)/);
      assert.match(read('Slider.css'), /\.zr-slider-ticks i\s*\{[^}]*background: var\(--component-slider-dot-brand\)/);
      assert.match(read('Slider.css'), /data-appearance="inline"\] \.zr-slider-ticks i\s*\{[^}]*background: var\(--component-slider-dot-inverse\)/);
    }
    for (const file of readdirSync(dir).filter(f => /\.(css|tsx?)$/.test(f))) {
      const source = read(file);
      for (const [, ref] of source.matchAll(/var\(\s*(--[\w-]+)\s*,/g)) {
        assert.ok(!names.has(ref), file + ' adds a fallback to internal token ' + ref);
      }
      for (const [, ref] of source.matchAll(/var\((--(?:component|color|radius|font|number|space|effect|bg|text|border|brand|support)-[\w-]+)/g)) {
        assert.ok(names.has(ref) || source.includes(ref + ':'), file + ' references ' + ref);
      }
    }
  });
}
