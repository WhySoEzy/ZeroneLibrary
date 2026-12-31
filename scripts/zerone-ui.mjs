import { posix } from 'node:path';
import catalog from './component-info.json' with { type: 'json' };
import { tokenSheet } from './zerone-prune.mjs';
import { renameTokens } from './zerone-token-renames.mjs';

const modules = new Map(Object.entries(catalog).map(([name, c]) => [c.symbol, { name, ...c }]));
const groups = new Map(
  [...modules].filter(([, c]) => c.composition.group).map(([k, c]) => [k, c.composition.group]),
);
const owners = new Map(Object.values(catalog).flatMap((c) => Object.entries(c.composition.imports)));
export function usageHint(name) {
  const item = catalog[name];
  if (!item) return '';
  const { group, guidance, related } = item.composition;
  return [
    guidance,
    group &&
      'For related items use ' + group.parent + ' with direct children. Default gap: ' + group.gap + '.',
    !group && related.length && 'Related: ' + related.join(', ') + '.',
  ]
    .filter(Boolean)
    .join(' ');
}

function walk(node, fn) {
  if (!node || typeof node.type !== 'string') return;
  fn(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) walk(child, fn);
    } else if (value && typeof value === 'object' && value.type) walk(value, fn);
  }
}
const attrs = (node) => node.openingElement?.attributes ?? [];
const attr = (node, key) => attrs(node).find((a) => a.name?.name === key);
const literal = (a) => a?.value?.value ?? a?.value?.expression?.value;
const spread = (node) => attrs(node).some((a) => a.type === 'JSXSpreadAttribute');
const customized = (node) =>
  attr(node, 'data-zerone-custom') || attr(node, 'className') || attr(node, 'style') || spread(node);
const mapped = (node) => {
  if (node.type === 'JSXElement') return node;
  const call = node.expression;
  if (
    call?.type === 'CallExpression' &&
    call.callee?.property?.name === 'map' &&
    call.arguments[0]?.body?.type === 'JSXElement'
  )
    return call.arguments[0].body;
};

function unwrap(node) {
  while (node?.type === 'TSAsExpression' || node?.type === 'TSSatisfiesExpression') node = node.expression;
  return node;
}

// Inspect static custom properties in TS theme objects and JSX styles without
// evaluating imports, spreads or dynamic expressions.
function styleField(field, styles, report, context) {
  if (field.type !== 'ObjectProperty' || (field.computed && field.key.type !== 'StringLiteral')) return;
  const name = field.key.value ?? field.key.name;
  if (typeof name !== 'string' || (!context && !name.startsWith('--'))) return;
  const expr = unwrap(field.value);
  const value =
    expr.type === 'TemplateLiteral' && !expr.expressions.length ? expr.quasis[0].value.cooked : expr.value;
  const prop = name.startsWith('--') ? name : name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
  if (typeof value === 'string' || (context && prop.startsWith('--')))
    styles.push({
      prop,
      value: typeof value === 'string' ? value : '',
      report,
      context,
      line: field.loc.start.line,
    });
}

function inspect(program, file, sourcePath, report, styles) {
  const bindings = new Map();
  const inline = new WeakSet();
  for (const imp of program.body) {
    if (imp.type !== 'ImportDeclaration' || imp.importKind === 'type') continue;
    const path = imp.source.value;
    const dest = (
      path.startsWith('.') ? posix.join(posix.dirname(file), path) : path.replace(/^@\//, 'src/')
    ).replace(/\.[jt]sx?$/, '');
    if (posix.dirname(dest) !== sourcePath) continue;
    const mod = posix.basename(dest);
    if (!modules.has(mod)) continue;
    for (const s of imp.specifiers) {
      if (s.importKind === 'type') continue;
      if (s.type === 'ImportNamespaceSpecifier') bindings.set(s.local.name + '.*', mod);
      else if (s.imported?.name && (owners.get(s.imported.name) ?? s.imported.name) === mod)
        bindings.set(s.local.name, s.imported.name);
    }
  }
  function symbol(node) {
    const tag = node.openingElement.name;
    if (tag.type === 'JSXMemberExpression') {
      const mod = bindings.get(tag.object.name + '.*'),
        name = tag.property.name;
      if (mod && (owners.get(name) ?? name) === mod) return name;
    } else return bindings.get(tag.name);
  }
  walk(program, (node) => {
    if (node.type === 'ObjectProperty' && !inline.has(node)) styleField(node, styles, report);
    if (
      node.type === 'CallExpression' &&
      node.callee.property?.name === 'setProperty' &&
      node.callee.object?.property?.name === 'style'
    ) {
      const [key, input] = node.arguments;
      if (typeof key?.value === 'string' && key.value.startsWith('--') && input)
        styles.push({
          prop: key.value,
          value: typeof input.value === 'string' ? input.value : '',
          report,
          line: node.loc.start.line,
        });
    }
    if (node.type !== 'JSXElement' && node.type !== 'JSXFragment') return;
    const kind = node.type === 'JSXElement' ? symbol(node) : undefined;
    const tag = node.openingElement?.name.name;
    const add = (severity, code, message, target = node) =>
      report(severity, code, message, target.loc.start.line);
    if (
      (tag === 'input' || kind === 'TextInput') &&
      ['date'].includes(literal(attr(node, 'type'))) &&
      !attr(node, 'data-zerone-custom')
    )
      add(
        'suggestion',
        'ui-native-date',
        'Review the native date input. Use DatePicker for a calendar or DateField for custom interaction.',
      );
    if (
      kind === 'DateField' &&
      !spread(node) &&
      !attr(node, 'onCalendarClick') &&
      !attr(node, 'disabled') &&
      !attr(node, 'data-zerone-custom')
    )
      add('warning', 'ui-calendar-action', 'Connect the calendar button or use DatePicker.');
    if (tag === 'select' && !attr(node, 'data-zerone-custom'))
      add('suggestion', 'ui-native-select', 'Consider Dropdown if a native select is not required.');
    if (
      kind === 'Button' &&
      !spread(node) &&
      !attr(node, 'aria-label') &&
      !attr(node, 'aria-labelledby') &&
      !attr(node, 'children') &&
      !node.children.some((c) => c.type !== 'JSXText' || c.value.trim()) &&
      (attr(node, 'startIcon') || attr(node, 'endIcon') || attr(node, 'iconOnly'))
    )
      add('warning', 'ui-button-name', 'Check the accessible name of this icon button.');
    if (kind === 'SelectionGroup' && !attr(node, 'legend') && !spread(node))
      add('error', 'ui-group-legend', 'SelectionGroup requires a legend.');
    if (kind === 'Chart' && typeof literal(attr(node, 'max')) === 'number' && literal(attr(node, 'max')) <= 0)
      add('warning', 'ui-chart-scale', 'Use a positive chart maximum.');
    if (kind === 'ProgressBar' && literal(attr(node, 'max')) === 0)
      add('warning', 'ui-progress-scale', 'Check the progress maximum.');
    const style = unwrap(attr(node, 'style')?.value?.expression);
    if (style?.type === 'ObjectExpression') {
      const context = [
        tag,
        literal(attr(node, 'className')),
        'data-theme=' + literal(attr(node, 'data-theme')),
      ].join(' ');
      for (const field of style.properties) {
        inline.add(field);
        if (!attr(node, 'data-zerone-custom')) styleField(field, styles, report, context);
      }
    }
    if (attr(node, 'data-zerone-custom')) return;
    const children = node.children.map(mapped).filter(Boolean);
    if (!children.length) return;
    for (const [item, group] of groups) {
      const same = children.filter((c) => symbol(c) === item);
      if (kind === group.parent) {
        const wrapped = children.find(
          (c) => !symbol(c) && c.children.some((child) => mapped(child) && symbol(mapped(child)) === item),
        );
        if (wrapped)
          add(
            'warning',
            'ui-group-wrapper',
            'Place ' + item + ' directly inside ' + kind + ' so it owns spacing.',
            wrapped,
          );
        if (item === 'SelectionControls') {
          const radios = same.filter(
            (c) => !spread(c) && (!attr(c, 'type') || literal(attr(c, 'type')) === 'radio'),
          );
          const names = radios.map((c) => literal(attr(c, 'name')) ?? literal(attr(node, 'name')) ?? '');
          if (new Set(names).size > 1)
            add('warning', 'ui-radio-name', 'Radio options for one question should share a name.');
        }
        continue;
      }
      if (!same.length || (same.length === 1 && node.children.includes(same[0]))) continue;
      if (item === 'Button' && ['nav', 'header', 'footer', 'form'].includes(tag)) continue;
      if (item !== 'Accordion' && children.length !== same.length) continue;
      add(
        item === 'Accordion' && !customized(node) ? 'warning' : 'suggestion',
        'ui-group-' + item.toLowerCase(),
        'Check repeated ' + item + '. ' + usageHint(modules.get(item).name),
        same[0],
      );
    }
  });
}

function collectStyles(node, styles, report, context = '') {
  if (node.type === 'css-decl') {
    const value = node.raws.value;
    if (typeof value === 'string')
      styles.push({
        prop: node.prop,
        value,
        context,
        report,
        line: node.source.start.line,
      });
    return;
  }
  const scope = context + ' ' + (node.raws?.selector ?? node.raws?.params ?? '');
  if (scope.includes('[data-zerone-custom]')) return;
  for (const child of node.nodes ?? []) collectStyles(child, styles, report, scope);
}

// Consult the installed sheet only. Reverse renames for role matching but always
// show actual project names, including renamed aliases and pruned installations.
function colorIndex(tokenCss, renames) {
  const { byName, declarations } = tokenSheet(tokenCss);
  const reverse = renames.map((batch) => batch.map(([from, to]) => [to, from])).reverse();
  const origin = (key) => renameTokens(key, reverse);
  const light = new Map(),
    dark = new Map();
  for (const { name, value, block } of declarations) {
    const mode = darkScope.test(block.selectors.join(' ')) ? dark : light;
    mode.set(name, value);
  }
  const modes = [light, new Map([...light, ...dark])];
  function resolve(name, mode) {
    const seen = new Set();
    while (mode.has(name) && !seen.has(name)) {
      seen.add(name);
      const value = mode.get(name);
      const ref = /^var\(\s*(--[\w-]+)\s*[,)]/.exec(value);
      if (!ref) return { primitive: name, color: normalizeColor(value) };
      name = ref[1];
    }
  }
  const aliases = new Map();
  for (const name of byName.keys()) {
    const original = origin(name);
    const role = /^--(text|bg|icon|border|brand)-/.exec(original)?.[1];
    if (!role) continue;
    for (const [index, mode] of modes.entries()) {
      const resolved = resolve(name, mode);
      if (!resolved?.color) continue;
      // A direct var() must match the same primitive. A literal can only
      // suggest a candidate, since unrelated palettes may share a hex value.
      for (const key of [resolved.primitive, resolved.color]) {
        const id = [index, role, key].join('/');
        if (!aliases.has(id) || /^--(?:text|bg|icon|border)-(?:surface|base|brand)-primary$/.test(original))
          aliases.set(id, name);
      }
    }
  }
  return {
    byName,
    palette: (name) => byName.has(name) && origin(name).startsWith('--color-'),
    alias: (name) => byName.has(name) && /^--(?:brand|text|icon|bg|border|support)-/.test(origin(name)),
    match(role, input, isDark, context) {
      const value = input.startsWith('--') ? input : normalizeColor(input);
      const name = aliases.get([Number(isDark), role, value].join('/'));
      if (!name) return;
      const canonical = origin(name);
      const status = /-status-([a-z]+)-/.exec(canonical)?.[1];
      if (status && !context.toLowerCase().includes(status)) return;
      if (
        canonical.startsWith('--bg-overlay-') &&
        (input.startsWith('--') || !/\b(?:backdrop|overlay|scrim)\b/i.test(context))
      )
        return;
      return name;
    },
  };
}

const darkScope = /(?:data-theme\s*=\s*["']?dark\b|prefers-color-scheme\s*:\s*dark\b)/i;
const simpleColors = new Map(
  Object.entries({
    white: '#ffffff',
    black: '#000000',
    red: '#ff0000',
    blue: '#0000ff',
    green: '#008000',
    yellow: '#ffff00',
    purple: '#800080',
    gray: '#808080',
    grey: '#808080',
    orange: '#ffa500',
    pink: '#ffc0cb',
    cyan: '#00ffff',
    lime: '#00ff00',
    navy: '#000080',
    teal: '#008080',
  }),
);
export function normalizeColor(input) {
  const color = input.toLowerCase();
  if (/^#[\da-f]{3,4}$/.test(color)) return '#' + color.slice(1).replace(/./g, '$&$&');
  if (/^#[\da-f]{6}(?:[\da-f]{2})?$/.test(color)) return color;
  const rgb = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)\s*(?:[,/]\s*1(?:\.0+)?)?\s*\)$/.exec(color);
  if (rgb && rgb.slice(1).every((n) => Number(n) <= 255))
    return (
      '#' +
      rgb
        .slice(1)
        .map((n) => Number(n).toString(16).padStart(2, '0'))
        .join('')
    );
  return simpleColors.get(color);
}

// Only inspect values of actual declarations. Skip strings, comments, URLs,
// and fallback literals in var(). Descend into gradients and shadow lists.
function* colors(value) {
  const tokens = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[\w-]+|[\w-]+\(?|[()]/g;
  let depth = 0,
    start = 0;
  for (const { 0: part, index } of value.matchAll(tokens)) {
    if (depth) {
      if (part.endsWith('(')) depth++;
      if (part === ')') depth--;
      if (!depth) {
        const fn = value.slice(start, index + 1);
        const ref = /^var\(\s*(--[\w-]+)\s*\)$/.exec(fn);
        if (ref) yield ref[1];
        else if (/^(?:rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color)\(/i.test(fn) && !/\b(?:var|env)\(/i.test(fn))
          yield fn;
      }
    } else if (/^(?:var|url|env|rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color)\($/i.test(part)) {
      start = index;
      depth = 1;
    } else if (normalizeColor(part)) yield part;
  }
}

const artwork = /(?:^|[\s.#_-])(?:artwork|illustration|logo|series|swatch|data-viz|data-point)(?=$|[\s_:-])/i;
const chart = /\b(?:chart|plot|graph|sparkline|recharts)\b/i;
const vector = /\b(?:svg|path|polygon|circle|rect|polyline|ellipse|line)\b/i;
const icon = /\bicon\b/i;
function colorRole(prop, context) {
  if (prop.startsWith('background')) return 'bg';
  if (/^(?:border|outline)/.test(prop)) return 'border';
  if (/^(?:fill|stroke)$/.test(prop) || (prop === 'color' && icon.test(context))) return 'icon';
  if (/^(?:color|text-decoration-color|caret-color)$/.test(prop)) return 'text';
  return '';
}

function reviewStyles(styles, tokenCss, renames) {
  const index = colorIndex(tokenCss, renames);
  const wrappers = new Map();
  const emitted = new Map();
  const uiUses = new Set();
  const artUses = new Set();
  const global = (scope) => /(?:^|\s)(?::root|html|\[data-theme)/.test(scope ?? '');
  // Follow custom names used for UI paint even if they do not say "brand".
  // Do not promote chart or illustration swatches to project palettes.
  for (const style of styles) {
    const { prop, value, context = '' } = style;
    const role = colorRole(prop, context);
    style.role = role;
    style.art =
      artwork.test(context) ||
      (prop.startsWith('--') && (artwork.test(prop) || chart.test(prop))) ||
      (chart.test(context) && (role === 'icon' || /\b(?:bar|dot|area|slice)\b/.test(context))) ||
      (vector.test(context) && role === 'icon' && !icon.test(context));
    style.inputs =
      role || prop.startsWith('--') || /(?:shadow|color|filter)$/.test(prop) ? [...colors(value)] : [];
    if (role) {
      for (const input of style.inputs) {
        if (input.startsWith('--')) (style.art ? artUses : uiUses).add(input);
      }
    }
    if (!prop.startsWith('--') || !global(context)) continue;
    if (!wrappers.has(prop)) wrappers.set(prop, new Set());
    wrappers.get(prop).add(value);
  }
  for (const { prop, value, context = '', report, line, role, art, inputs } of styles) {
    // Deduplicate repeated values per file, theme and role, and entire ramps by group.
    if (!emitted.has(report)) emitted.set(report, new Set());
    const seen = emitted.get(report);
    const note = (code, key, text, severity = 'suggestion') => {
      if (seen.has(code + key)) return;
      seen.add(code + key);
      report(severity, code, text, line);
    };
    if (index.palette(prop)) {
      const group = prop.replace(/-(?:alpha-)?\d+$/, '');
      note(
        'ui-duplicate-palette',
        group,
        group + ' is already defined in zerone-tokens.css. Update the Global palette there.',
        'warning',
      );
      continue;
    }
    if (index.alias(prop)) {
      note(
        'ui-alias-override',
        prop + darkScope.test(context),
        prop + ' overrides an installed Alias. Set its Light and Dark bindings in zerone-tokens.css.',
        'warning',
      );
      continue;
    }
    if (art || (artUses.has(prop) && !uiUses.has(prop))) continue;
    const custom = prop.startsWith('--');
    if (custom) {
      const group = prop.replace(/-(?:alpha-)?\d+$/, '');
      const isPalette =
        /^--color-/.test(group) || /-(?:brand|primary|secondary|tertiary|accent)(?:-|$)/.test(group);
      const primitive = inputs.some((c) => !c.startsWith('--') || index.palette(c));
      if ((isPalette || uiUses.has(prop)) && primitive) {
        note(
          'ui-brand-palette',
          group,
          group +
            ' defines UI colors outside zerone-tokens.css. Reuse an Alias or define brand values in Global and bind an Alias there.',
          'warning',
        );
        continue;
      }
      const alias = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value)?.[1];
      if (
        alias &&
        !index.byName.has(prop) &&
        global(context) &&
        wrappers.get(prop)?.size === 1 &&
        index.byName.has(alias)
      )
        note(
          'ui-token-wrapper',
          prop,
          prop +
            ' forwards ' +
            alias +
            '. Consider using var(' +
            alias +
            ') directly unless the app needs a separate role.',
        );
      if (alias) continue;
    }
    for (const input of inputs) {
      const ref = input.startsWith('--');
      if (ref && !index.palette(input)) continue;
      const isDark = darkScope.test(context);
      const match = role && index.match(role, input, isDark, context);
      if (ref && !match) continue;
      const theme = isDark ? 'Dark' : 'Light';
      const suggestion = match
        ? theme +
          ' matches var(' +
          match +
          '). ' +
          (index.match(role, input, !isDark, context) === match
            ? 'Both themes match. Verify the intended role.'
            : 'The other theme differs. Review the actual surface before replacing.')
        : 'Check for a suitable installed Alias before using a custom color.';
      note(
        ref ? 'ui-color-alias' : 'ui-hardcoded-color',
        [role, isDark, match, normalizeColor(input) ?? input].join('/'),
        prop + ' uses ' + input + '. ' + suggestion,
      );
    }
  }
}

// A template can contain dozens of global swatches. Keep the terminal short
// without discarding the individual locations used by --json consumers.
function summarizeColors(findings) {
  const perFile = new Map();
  for (const finding of findings) {
    if (finding.code !== 'ui-hardcoded-color') continue;
    if (!perFile.has(finding.file)) perFile.set(finding.file, []);
    perFile.get(finding.file).push(finding);
  }
  return findings.flatMap((finding) => {
    const list = perFile.get(finding.file);
    if (finding.code !== 'ui-hardcoded-color' || list.length <= 4) return [finding];
    if (list[0] !== finding) return [];
    return [
      {
        ...finding,
        message:
          finding.file +
          ':' +
          finding.line +
          ' ' +
          list.length +
          ' distinct color uses. Review installed aliases and both themes. Use --json for locations.',
        locations: list.map(({ line, message }) => ({ line, message })),
      },
    ];
  });
}

export async function auditUI(files, sourcePath, tokenCss = '', tokenRenames = []) {
  // Reuse the CLI's existing parser. Never execute app code or load project plugins.
  const { parsers } = await import('prettier/plugins/babel');
  const { parsers: css } = await import('prettier/plugins/postcss');
  const findings = [];
  const styles = [];
  let scanned = 0,
    skipped = 0;
  for (const [file, source] of files) {
    if (file.startsWith(sourcePath + '/') || /\.min\.css$/i.test(file)) continue;
    const report = (severity, code, message, line) =>
      findings.push({ severity, code, file, line, message: file + ':' + line + ' ' + message });
    let ast;
    if (/\.css$/i.test(file)) {
      try {
        ast = await css.css.parse(source, { parser: 'css' });
      } catch {
        skipped++;
        report('warning', 'ui-css-parse', 'Unable to inspect CSS. Check the stylesheet manually.', 1);
        continue;
      }
      scanned++;
      collectStyles(ast, styles, report);
      continue;
    }
    if (!/\.[jt]sx?$/.test(file) || (!source.includes('<') && !/['"]--[\w-]+['"]/.test(source))) continue;
    try {
      ast = await parsers['babel-ts'].parse(source, {});
    } catch {
      skipped++;
      report('warning', 'ui-parse', 'Unable to inspect JS/TS. Check the source manually.', 1);
      continue;
    }
    scanned++;
    inspect(ast.program, file, sourcePath, report, styles);
  }
  if (styles.length) reviewStyles(styles, tokenCss, tokenRenames);
  return { scanned, skipped, findings: summarizeColors(findings) };
}
