# Zerone Library

Zerone is a copy-and-paste React design system with TypeScript components, plain CSS, and light and dark design tokens. The [Zerone documentation website](https://github.com/WhySoEzy/ZeroneDS) has its own repository.

| Edition | Tokens | Source | Figma |
| --- | --- | --- | --- |
| 2.0 | Global, Alias, and Component | [React, CSS, and tokens](editions/2.0) · [Global tokens](skills/zerone/references/global-tokens.md#20) | [Zerone 2.0](https://www.figma.com/community/file/1420604836785710311/zerone-library-2-0) |
| 2.0 Lite | Global and Alias | [React, CSS, and tokens](editions/2.0-lite) · [Global tokens](skills/zerone/references/global-tokens.md#20-lite) | [Zerone 2.0 Lite](https://www.figma.com/community/file/1501123476616291541/zerone-library-2-0-lite) |

Both editions use the same React source and have their own stylesheets. Choose one edition per app because the token names and CSS selectors are shared.

## Quick start

Use an existing React + TypeScript app that supports CSS imports. Your app keeps its own dependencies and build commands.

### Create a test app (optional)

If you already have a React + TypeScript app, open its folder and go straight to [Install with the CLI](#install-with-the-cli). If you're starting from an empty folder, use these commands to create a test app with [Vite](https://vite.dev/guide/#scaffolding-your-first-vite-project).

```sh
npm create vite@latest zerone-test -- --template react-ts --no-interactive
cd zerone-test
npm install
```

In VS Code, open `zerone-test` with **File → Open Folder**. The Explorer should show `package.json` alongside `src/`.

### Install with the CLI

Run the command for your edition from the folder containing your app's `package.json`. If the CLI reports that `package.json` is missing, check that your terminal is open in the app folder.

**Zerone 2.0**

```sh
npm exec --yes --package=git+https://github.com/WhySoEzy/ZeroneLibrary.git -- zerone init --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npm exec --yes --package=git+https://github.com/WhySoEzy/ZeroneLibrary.git -- zerone init --edition 2.0-lite
```

If you already cloned ZeroneLibrary, run `node <path-to-ZeroneLibrary>/scripts/zerone.mjs init --edition <2.0|2.0-lite>` from your app using the edition you want.

The CLI copies the selected edition's React, CSS and token files into `src/zerone/` and merges bundled assets into `public/assets/zerone/`. Rerunning it skips identical files. If an existing file differs, the CLI lists the conflicting paths before copying anything. Continue at [Render your first component](#3-render-your-first-component) to add the CSS import and try `Button`.

The CLI also adds the [Zerone Agent Skill](#for-ai-agents) at `skills/zerone/`. On a rerun, it replaces the old `src/zerone/zerone-library.md` if the file matches the original CLI copy. Your edits to that file are preserved.

### Switch editions

From your app folder, install or refresh the CLI from GitHub.

```sh
npm install --save-dev --prefer-online git+https://github.com/WhySoEzy/ZeroneLibrary.git
```

Run the command for the edition you want to use.

```sh
# Switch to Zerone 2.0
npx zerone switch --edition 2.0

# Switch to Zerone 2.0 Lite
npx zerone switch --edition 2.0-lite
```

The CLI previews the changes, asks for confirmation, and saves the previous files and installation record in `.zerone/backups/switch-*/`. A selective installation keeps its component selection. Formatting-only changes to CSS and TSX are accepted when the CLI can verify the original file against the installation record. The CLI stops for content conflicts.

### Move assets from an existing installation

Refresh the CLI, then run `npx zerone update --all --edition 2.0` or `npx zerone update --all --edition 2.0-lite` for the edition you use. Review the list and confirm to install the new asset folder and back up the unchanged Zerone assets removed from their old locations. Local edits and app-owned assets at the old paths are preserved. Switching editions also migrates the assets.

### Update installed files

Run the command for the edition already installed in your app.

#### Update one file

These examples update `zerone-typography.css`. To update a different file, use its name in `src/zerone/` or its path from the app folder.

**Zerone 2.0**

```sh
npm exec --yes --package=git+https://github.com/WhySoEzy/ZeroneLibrary.git -- zerone update zerone-typography.css --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npm exec --yes --package=git+https://github.com/WhySoEzy/ZeroneLibrary.git -- zerone update zerone-typography.css --edition 2.0-lite
```

#### Update multiple files

List the filenames or project-relative paths separated by spaces. These examples update `Button.tsx` and `Button.css` together.

**Zerone 2.0**

```sh
npm exec --yes --package=git+https://github.com/WhySoEzy/ZeroneLibrary.git -- zerone update Button.tsx Button.css --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npm exec --yes --package=git+https://github.com/WhySoEzy/ZeroneLibrary.git -- zerone update Button.tsx Button.css --edition 2.0-lite
```

#### Update the whole edition

Use `--all` to check the entire edition for files to add or replace.

**Zerone 2.0**

```sh
npm exec --yes --package=git+https://github.com/WhySoEzy/ZeroneLibrary.git -- zerone update --all --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npm exec --yes --package=git+https://github.com/WhySoEzy/ZeroneLibrary.git -- zerone update --all --edition 2.0-lite
```

Review the list and type `y` once to confirm all changes. The CLI saves the replaced files in one `.zerone/backups/update-*/` folder, using the same relative paths as in your app. To restore a file, copy its backup to the original path.

For both editions, `update --all` lists the old `src/zerone/zerone-library.md` for removal when it matches the original CLI copy. After confirmation, the CLI backs up the file before removing it. An edited copy is preserved even with `--overwrite`.

The CLI skips tracked files you have edited unless you explicitly add `--overwrite`. Files from earlier installs without a recorded baseline are shown as untracked before confirmation. Review those paths before confirming.

### 1. Download one edition

- **From a ZIP** — Open [GitHub Releases](https://github.com/WhySoEzy/ZeroneLibrary/releases), choose a release, and look under **Assets** for the edition you need.
- **From a Git checkout** — Open [`editions/2.0/`](editions/2.0) or [`editions/2.0-lite/`](editions/2.0-lite) and use only that folder in your app. You can leave the other edition and the repo's tests and scripts in the checkout.

### 2. Copy the source and assets

Copy the chosen edition's `.tsx` and `.css` files into `src/zerone/`. Keep them together so relative imports between components and stylesheets resolve. Copy the contents of the edition's `public/assets/zerone/` into your app's `public/assets/zerone/`, preserving subfolders. Some components load assets from `/assets/zerone/` at runtime.

```text
your-app/
├── public/
│   └── assets/zerone/
└── src/
    ├── App.tsx
    └── zerone/
        ├── Button.tsx
        ├── Button.css
        ├── zerone-tokens.css
        └── …
```

### 3. Render your first component

In a simple React app, this can go in `src/App.tsx`. Import the edition's `zerone-tokens.css` once in your app. If your framework has a global CSS entry point, put the token import there. Each component loads its own stylesheet.

```tsx
import './zerone/zerone-tokens.css';
import { Button } from './zerone/Button';

export default function App() {
  return <Button variant="outline" onClick={() => window.alert('Zerone is ready')}>Continue</Button>;
}
```

Run your app's usual dev command and click **Continue**. For more examples and supported props, see the component's **Preview** and **API reference** on the [Zerone docs site](https://zerone-design-system-site.vercel.app/button/).

### Theme and common setup issues

- Set `data-theme="light"` or `data-theme="dark"` on the root `<html>` element to force a theme. Omit the attribute to follow the system color preference. Load Inter in the app to match Zerone's default typography, or use the system font fallback.
- If components appear unstyled, check that `zerone-tokens.css` is loaded globally and that each `.css` file sits next to its `.tsx` file.
- If icons or images are missing, check that the browser can load the requested `/assets/zerone/…` URL and that the edition's asset subfolders are intact.

## Text styles

Import `zerone-typography.css` from the same edition as your tokens to apply a Figma Text style with one CSS class.

```tsx
import './zerone/zerone-tokens.css';
import './zerone/zerone-typography.css';

export function PageHeading() {
  return (
    <header>
      <h1 className="text-web-h1-bold">Account settings</h1>
      <p className="text-web-body-md-extend-regular">Manage your profile and preferences.</p>
    </header>
  );
}
```

Use `text-web-` for the Web scale, `text-app-` for the App scale, and `text-component-` for component text styles. Class names follow the Figma style path in lowercase with hyphens. For example, `App/Body-lg/Italic/Medium` maps to `text-app-body-lg-italic-medium`, and `Component/Web/Button/Small` maps to `text-component-web-button-small`. Load Inter’s italic face if you use italic presets.

## For AI agents

The [Zerone Agent Skill](skills/zerone/SKILL.md) guides coding agents through finding an app's edition, reading component APIs, and using the tokens the app already ships. Add the `skills/zerone` folder to a skill directory supported by your agent. For Codex, use `.agents/skills/zerone/` in your application repository. Keep `references/` with `SKILL.md`.

After updating component exports, run `npm run generate:skill` to refresh the component catalog. Maintain the [token references](skills/zerone/references/) with changes to the edition CSS.

## Development

Use Node.js 24. Run `npm ci`, `npm run check`, and `npm test` to type-check and bundle both editions and smoke-test their React rendering. See [contributing](CONTRIBUTING.md) for the edition and asset conventions.

## License

Zerone's original code and documentation are available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for redistributed material.
