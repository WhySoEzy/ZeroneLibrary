const propertyName = /^--[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const matches = (name, from) => name === from || name.startsWith(`${from}-`);

export function validateRenameBatch(batch) {
  if (!Array.isArray(batch) || !batch.length) throw new Error('Provide at least one token rename pair.');
  const names = [];
  for (const pair of batch) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair.some(name => typeof name !== 'string' || !propertyName.test(name))) {
      throw new Error('Use token paths like color/primary or CSS names like --color-primary.');
    }
    for (const name of pair) {
      if (names.some(other => matches(name, other) || matches(other, name))) {
        throw new Error(`Overlapping rename paths at ${name}. Use separate commands for successive renames.`);
      }
      names.push(name);
    }
  }
}

export function parseRenamePairs(input) {
  const explicit = (input.length > 2 && input[1] === 'to') || input.includes('--and');
  const name = value => value.startsWith('--') ? value : `--${value.replaceAll('/', '-')}`;
  const batch = [];
  if (explicit) {
    for (let index = 0; index < input.length; index += 4) {
      const [from, toKeyword, to, separator] = input.slice(index, index + 4);
      if (from === '--and' || toKeyword !== 'to' || !to || to === '--and' ||
          (index + 3 < input.length && (separator !== '--and' || index + 4 === input.length))) {
        throw new Error('Use <old> to <new> [--and <old> to <new> ...].');
      }
      batch.push([name(from), name(to)]);
    }
  } else {
    if (!input.length || input.length % 2) throw new Error('Use <old> to <new> or provide complete <old> <new> pairs.');
    for (let index = 0; index < input.length; index += 2) batch.push([name(input[index]), name(input[index + 1])]);
  }
  validateRenameBatch(batch);
  return { batch, explicit };
}

const renamedName = (name, batch) => {
  const pair = batch.find(([from]) => matches(name, from));
  return pair ? pair[1] + name.slice(pair[0].length) : name;
};

export function declaredTokens(text) {
  return [...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?<![\w-])(--[a-z][\w-]*)["']?\s*:/g)].map(match => match[1]);
}

export function checkRenameCollisions(names, batch) {
  const original = new Set(names);
  for (const name of original) {
    const target = renamedName(name, batch);
    if (target !== name && original.has(target)) throw new Error(`Token rename would collide with ${target}.`);
  }
}

export function checkRenameSources(names, batch) {
  for (const [from] of batch) {
    if (!names.some(name => matches(name, from))) throw new Error(`No installed token or token group matches ${from}.`);
  }
}

export function renameTokens(text, batches) {
  for (const batch of batches) {
    text = text.replace(/(?<![\w-])--[a-z][\w-]*/g, name => renamedName(name, batch));
  }
  return text;
}

export function checkBundledRenames(text, batches) {
  let names = declaredTokens(text);
  for (const batch of batches) {
    checkRenameCollisions(names, batch);
    names = names.map(name => renamedName(name, batch));
  }
}

const ignoredDirectories = new Set(['.git', '.zerone', 'node_modules', 'dist', 'build', 'out', 'coverage', '.next', '.astro', '.output', '.nuxt', '.svelte-kit', '.turbo', '.cache', '.vite', '.vercel']);
const codeFile = /\.(?:css|scss|sass|less|styl|[cm]?[jt]s|[jt]sx|html?|vue|svelte|astro|svg|mdx?|json|ya?ml)$/i;

export async function* projectTokenFiles(directory, readDirectory, prefix = '', reportLink) {
  for (const entry of await readDirectory(directory, { withFileTypes: true })) {
    const path = `${prefix}${entry.name}`;
    if (entry.isDirectory() && !ignoredDirectories.has(entry.name)) {
      yield* projectTokenFiles(`${directory}/${entry.name}`, readDirectory, `${path}/`, reportLink);
    } else if (entry.isFile() && codeFile.test(entry.name) && !/^(?:package-lock\.json|pnpm-lock\.yaml)$/i.test(entry.name)) {
      yield path;
    } else if (entry.isSymbolicLink() && !ignoredDirectories.has(entry.name)) {
      reportLink?.(path);
    }
  }
}
