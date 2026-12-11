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

Run these commands from the app folder containing your project's `package.json`. Install the [Zerone source v1.1.2 release](https://github.com/WhySoEzy/ZeroneLibrary/releases/tag/v1.1.2) as a development dependency once, then use `npx zerone`.

```sh
npm i -D "WhySoEzy/ZeroneLibrary#v1.1.2"
```

Choose one edition and one installation option.

#### Install a full edition

```sh
# Zerone 2.0
npx zerone init --edition 2.0

# Zerone 2.0 Lite
npx zerone init --edition 2.0-lite
```

#### Install selected components

Run the command for your edition to install Button and Modal with their styles, assets, dependencies, tokens and typography.

**Zerone 2.0**

```sh
npx zerone add button modal --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npx zerone add button modal --edition 2.0-lite
```

To look up component names, run `npx zerone list --edition 2.0` or `npx zerone list --edition 2.0-lite`. This step is optional. Subsequent `add` commands can omit `--edition` and preserve existing files, including local edits.

Component files go in `src/zerone/` and assets go in `public/assets/zerone/`. Run `npx zerone status` to see the edition, installed components and any modified or missing tracked files. Both installation options also add the [Zerone Agent Skill](#for-ai-agents) at `skills/zerone/`. Continue at [Render your first component](#3-render-your-first-component).

### Switch editions

From your app folder, run the command for the edition you want to use.

```sh
# Switch to Zerone 2.0
npx zerone switch --edition 2.0

# Switch to Zerone 2.0 Lite
npx zerone switch --edition 2.0-lite
```

The CLI previews the changes, asks for confirmation, and saves the previous files and installation record in `.zerone/backups/switch-*/`. A selective installation keeps its component selection. Formatting-only changes to CSS and TSX are accepted when the CLI can verify the original file against the installation record. The CLI stops for content conflicts.

### Move assets from an existing installation

Install the release you want, then run `npx zerone update --all --edition 2.0` or `npx zerone update --all --edition 2.0-lite` for the edition you use. Review the list and confirm to install the new asset folder and back up the unchanged Zerone assets removed from their old locations. Local edits and app-owned assets at the old paths are preserved. Switching editions also migrates the assets.

### Upgrade the CLI and installed source together

Run this from an npm project that already has Zerone installed:

```sh
npx zerone upgrade
```

This checks the latest stable GitHub Release and detects your edition and installed components. Review the release and file changes, then confirm once. Zerone backs up replaced files and npm project metadata under `.zerone/backups/upgrade-*/`. It preserves tracked local edits and reapplies saved token renames.

`v1.1.0` is the first release with `upgrade`. If your CLI is older, run the install command above once. Both editions use the same CLI release.

### Update installed files from the CLI you already have

Use `update` to copy files from the CLI version already installed in your app. Use a tagged install from [GitHub Releases](https://github.com/WhySoEzy/ZeroneLibrary/releases) first if you want a specific version.

#### Update one file

These examples update `zerone-typography.css`. To update a different file, use its name in `src/zerone/` or its path from the app folder.

**Zerone 2.0**

```sh
npx zerone update zerone-typography.css --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npx zerone update zerone-typography.css --edition 2.0-lite
```

#### Update multiple files

List the filenames or project-relative paths separated by spaces. These examples update `Button.tsx` and `Button.css` together.

**Zerone 2.0**

```sh
npx zerone update Button.tsx Button.css --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npx zerone update Button.tsx Button.css --edition 2.0-lite
```

#### Update the whole edition

Use `--all` to update your full edition or the components and dependencies in a selective install.

**Zerone 2.0**

```sh
npx zerone update --all --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npx zerone update --all --edition 2.0-lite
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

### Rename tokens in your project

From the app folder, put `to` between the old and new token paths. Use `--and` to rename multiple tokens or groups together. `color/primary` selects the exact token and its descendants, such as `--color-primary-50` and `--color-primary-alpha-10`.

```sh
npx zerone token rename color/primary to color/bluesea --and color/red to color/coral
```

Review the affected files and confirm once to back up and apply the changes. Add `--dry-run` to preview and exit.

This syntax is available from `v1.1.1`. On `v1.1.0`, pass old and new paths as consecutive pairs and add `--apply` to confirm and apply the changes.

Group renames preserve shade and alpha suffixes. Declarations and literal references in project CSS, TSX and other supported text files are updated together. Existing token values are preserved. Dependency, build and Zerone backup directories are excluded from the scan. Review any names constructed dynamically in your app.

Zerone stores the rename rules in `.zerone/install.json` and reapplies them on later `add`, `update` and `switch` commands. Keep that record with your app. `update` still skips managed files with local edits by default.

### Prune unused tokens and components

Run this from your app folder after wiring up its components and theme. Zerone checks app source and installed files for references, including dependencies through components and Light and Dark token declarations.

```sh
npx zerone prune --apply
```

Omit `--apply` to preview. With `--apply`, review the candidates and confirm once. The CLI preserves edited component files and customized token declarations, and flags detected dynamic references for review. Changes are backed up under `.zerone/backups/prune-*/`. Keep `.zerone/install.json` so later updates remember which items were removed. Updates preview any removed item that a retained component or token needs again.

### Undo the last prune

Restore the files and installation record from the most recent prune backup. Review the file list and confirm once.

```sh
npx zerone prune undo
```

Add `--dry-run` to preview. Undo stops if the installation record or a file it would restore has changed since the prune. Review the original files under `.zerone/backups/prune-*/` and merge them manually in that case.

### Restore token groups

Restore a group from the installed edition, including its shades and alpha tokens.

```sh
npx zerone token group add color/primary
```

Join multiple groups with `--and` to restore them in one confirmation.

```sh
npx zerone token group add color/primary --and color/red
```

Add `--dry-run` to preview. The CLI backs up the CSS and installation record, restores required dependencies, applies saved renames and preserves existing declarations. Use a group path such as `color/primary`. To restore a component, use `npx zerone add <component>`.

`prune undo` and `token group add` support 2.0 and 2.0 Lite and are available from `v1.1.2`.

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
