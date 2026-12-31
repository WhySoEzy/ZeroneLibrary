import { renameTokens } from './zerone-token-renames.mjs';
import { tokenSheet } from './zerone-prune.mjs';
import { normalizeColor } from './zerone-ui.mjs';

// Only resolve known theme scopes. Never treat translucent or dynamic paint
// as opaque, or let an unrelated selector shadow a root declaration.
function scope(block) {
  const selector = block.selectors.join(' ');
  if (selector === ':root') return 'light';
  if (/^:root\[data-theme=["']?dark["']?\]$/.test(selector)) return 'dark';
  if (/^@media\s*\(prefers-color-scheme:\s*dark\)\s*:root:not\(\[data-theme\]\)$/.test(selector)) return 'system-dark';
}

function modes(sheet) {
  const scopes = { light: new Map(), dark: new Map(), 'system-dark': new Map() };
  for (const entry of sheet.declarations) scopes[scope(entry.block)]?.set(entry.name, entry);
  return scopes;
}

function resolve(values, name, seen = new Set()) {
  const entry = values.get(name);
  if (!entry || seen.has(name)) return;
  seen.add(name);
  const value = entry.value.replace(/\s*!\s*important\s*$/i, '');
  const ref = /^var\(\s*(--[\w-]+)\s*(?:,\s*([^()]+))?\)$/.exec(value);
  if (!ref) return normalizeColor(value);
  if (!values.has(ref[1]) && ref[2]) return normalizeColor(ref[2].trim());
  return resolve(values, ref[1], seen);
}

function luminance(hex) {
  if (!/^#[a-f0-9]{6}(?:ff)?$/i.test(hex)) return;
  const [r, g, b] = hex.slice(1, 7).match(/../g).map(pair => {
    const c = parseInt(pair, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a, b) {
  const x = luminance(a), y = luminance(b);
  if (x === undefined || y === undefined) return null;
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export function checkContrast(sheet, renames = []) {
  const name = key => renameTokens('--' + key, renames);
  const scopes = modes(sheet);
  const results = [];
  for (const [mode, overrides] of Object.entries(scopes)) {
    if (!overrides.size) continue;
    const values = new Map([...scopes.light, ...overrides]);
    const add = (role, fg, bg, minimum = 4.5) => {
      const foreground = name(fg), background = name(bg);
      const ratio = contrastRatio(resolve(values, foreground), resolve(values, background));
      const status = ratio === null ? 'unverified' : ratio >= minimum ? 'pass' : 'review';
      results.push({ mode, role, foreground, background, minimum, ratio, status });
    };
    for (const surface of ['primary', 'secondary']) {
      const bg = 'bg-surface-' + surface;
      add('body', 'text-base-primary', bg);
      add('brand text', 'text-brand-primary', bg);
      add('brand icon', 'icon-brand-primary', bg, 3);
    }
    const full = values.has(name('component-button-brand-solid-text'));
    add('solid button', full ? 'component-button-brand-solid-text' : 'text-base-inverse-primary',
      full ? 'component-button-brand-solid-background-default' : 'bg-brand-primary');
    add('inverse solid button', full ? 'component-button-brandinverse-solid-text' : 'text-brand-primary',
      full ? 'component-button-brandinverse-solid-background-default' : 'bg-brand-inverse-primary');
  }
  return results;
}
