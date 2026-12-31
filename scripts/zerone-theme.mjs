import { tokenSheet } from './zerone-prune.mjs';
import { renameTokens } from './zerone-token-renames.mjs';

// Match Zerone Dev's makeBrandPalette for custom colors. Keep the installed
// aliases intact so the app still chooses its own Light and Dark shades.
const light = { 50: 0.91, 100: 0.82, 200: 0.66, 300: 0.51, 400: 0.35, 500: 0.18, 600: 0.1 };
const dark = { 800: 0.12, 900: 0.24, 950: 0.35 };
const hex = (n) => Math.round(n).toString(16).padStart(2, '0').toUpperCase();

function brandPalette(input) {
  const match = typeof input === 'string' && /^#?([a-f0-9]{3}|[a-f0-9]{6})$/i.exec(input.trim());
  if (!match) throw new Error('Use a hex color such as --color "#006B5F" or --color "#16A".');
  const seed = (match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1]).toUpperCase();
  const channels = seed.match(/../g).map((pair) => parseInt(pair, 16));
  const palette = { 700: '#' + seed };
  for (const [weights, target] of [
    [light, 255],
    [dark, 0],
  ]) {
    for (const [shade, weight] of Object.entries(weights)) {
      palette[shade] = '#' + channels.map((c) => hex(c + (target - c) * weight)).join('');
    }
  }
  for (const alpha of [50, 40, 30, 20, 10]) {
    palette['alpha-' + alpha] = palette[700] + hex((alpha * 255) / 100);
  }
  return palette;
}

function fontFamily(input) {
  const name = typeof input === 'string' && input.trim();
  if (!name || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _.'+&-]*$/u.test(name))
    throw new Error(
      'Provide one font family, for example --font "Be Vietnam Pro". Load the font in your app.',
    );
  return /^[A-Za-z][A-Za-z0-9_-]*$/.test(name) &&
    !/^(initial|inherit|unset|revert|revert-layer|default)$/i.test(name)
    ? name
    : '"' + name + '"';
}

const palettes = ['primary', 'secondary', 'tertiary'];
const rootEntries = (sheet, name) =>
  (sheet.byName.get(name) ?? []).filter((entry) => entry.block.key === '[":root"]');

// An optional palette may not exist yet when another group is renamed to its name.
// Reject such collisions rather than recoloring the original group.
function paletteToken(name, renames) {
  for (const batch of renames) {
    if (batch.some(([, to]) => name === to || name.startsWith(to + '-'))) {
      throw new Error(`Palette token ${name} would collide with a renamed token. Review token rename history.`);
    }
    name = renameTokens(name, [batch]);
  }
  return name;
}

function insertPalette(sheet, palette, stops, renames) {
  const keys = Object.keys(stops);
  const names = keys.map((key) => paletteToken(`--color-${palette}-${key}`, renames));
  if (names.some((name) => sheet.byName.has(name))) {
    if (names.some((name) => !rootEntries(sheet, name).length)) {
      throw new Error(`Incomplete Color/${palette} palette. Review existing declarations before setting this group.`);
    }
    return null; // A complete group uses the same in-place edit path as primary.
  }

  // Use the last contiguous stop of the preceding palette. Prune/restore may
  // have appended individual shades elsewhere in the sheet.
  let anchor;
  for (const group of palettes.slice(0, palettes.indexOf(palette)).reverse()) {
    const preceding = new Set(keys.map((key) => renameTokens(`--color-${group}-${key}`, renames)));
    for (const entry of sheet.declarations) {
      if (preceding.has(entry.name) && entry.block.key === '[":root"]') anchor = entry;
      else if (anchor) break;
    }
    if (anchor) break;
  }
  if (!anchor) throw new Error('Restore the Global primary palette before adding another color.');
  const start = anchor.to;
  const newline = sheet.css.includes('\r\n') ? '\r\n' : '\n';
  const lines = names.map((name, i) => `  ${name}: ${stops[keys[i]]};`);
  const prefix = sheet.css[start - 1] === ';' ? '' : ';';
  const value = prefix + ['', '', `  /* Global / Color / ${palette} */`, ...lines].join(newline);
  return { start, end: start, value };
}

// Resolve every original name separately. A project might rename an entire
// collection, then rename just one of its tokens in a later operation.
export function customizeTheme(css, { color, font, renames = [], palette } = {}) {
  if (palette !== undefined && !palettes.includes(palette))
    throw new Error('Choose --palette primary, secondary or tertiary.');
  if (palette !== undefined && color === undefined) throw new Error('--palette requires --color.');
  if (color === undefined && font === undefined) throw new Error('Provide --color, --font or both.');
  const sheet = tokenSheet(css);
  const targets = new Map();
  const edits = [];
  if (color !== undefined) {
    const group = palette ?? 'primary';
    const stops = brandPalette(color);
    const insert = group !== 'primary' && insertPalette(sheet, group, stops, renames);
    if (insert) edits.push(insert);
    else {
      for (const [key, value] of Object.entries(stops)) targets.set(`--color-${group}-${key}`, value);
    }
  }
  if (font !== undefined) targets.set('--font-family', fontFamily(font));

  for (const [original, value] of targets) {
    const name = renameTokens(original, renames);
    const roots = rootEntries(sheet, name);
    if (!roots.length) {
      const group = renameTokens(original === '--font-family' ? '--font' : '--color-primary', renames);
      const path = group.slice(2).replaceAll('-', '/');
      throw new Error(
        `Missing :root token ${name}. Check renames or restore pruned tokens with zerone token group add ${path}.`,
      );
    }
    if (roots.length > 1)
      throw new Error(`Multiple :root declarations for ${name}. Resolve duplicates before setting a theme.`);
    const { from, to } = roots[0];
    // Mask comments to retain their original offsets, including comments before
    // the token value. Preserve spacing, !important, semicolons and line endings.
    const declaration = css.slice(from, to).replace(/\/\*[\s\S]*?\*\//g, (m) => ' '.repeat(m.length));
    const prefix = /^--[\w-]+\s*:\s*/.exec(declaration)[0];
    const old = declaration.slice(prefix.length).replace(/\s*(?:!\s*important\s*)?;?$/i, '');
    const start = from + prefix.length;
    if (!old || old !== css.slice(start, start + old.length))
      throw new Error(`Check the value or embedded comments in ${name} before setting a theme.`);
    if (old === value || (original !== '--font-family' && old.toUpperCase() === value)) continue;
    edits.push({ start, end: start + old.length, value });
  }
  let output = css;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    output = output.slice(0, edit.start) + edit.value + output.slice(edit.end);
  }
  return output;
}
