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

If you already have a React + TypeScript app, open its folder and go straight to [Install the CLI once](#install-the-cli-once). If you're starting from an empty folder, use these commands to create a test app with [Vite](https://vite.dev/guide/#scaffolding-your-first-vite-project).

```sh
npm create vite@latest zerone-test -- --template react-ts --no-interactive
cd zerone-test
npm install
```

In VS Code, open `zerone-test` with **File → Open Folder**. The Explorer should show `package.json` alongside `src/`.

### Install the CLI once

From the folder containing your app's `package.json`, add the CLI as a development dependency. After this step, run Zerone commands with `npx zerone`.

```sh
npm i -D "WhySoEzy/ZeroneLibrary#v1.1.4"
```

### Choose how to install Zerone

Choose 2.0 for Global, Alias and Component tokens, or 2.0 Lite for Global and Alias tokens. Choose one edition per app and one of the installation options below.

#### Install a full edition

Use `init` to install the full component library, styles, assets and [Agent Skill](#for-ai-agents).

**Zerone 2.0**

```sh
npx zerone init --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npx zerone init --edition 2.0-lite
```

Rerunning `init` skips identical files and reports conflicting paths before copying. It also copies the Agent Skill to `skills/zerone/`. See [For AI agents](#for-ai-agents) to register it with your agent.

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

If your app imports `TreeSelectSupportItem` from `./TreeSelectSupportItem`, import it from `./TreeSelect` after updating. `npx zerone add tree-select` installs the merged component for your current edition. Once your app uses the new import, you can remove any old `TreeSelectSupportItem.tsx` and `TreeSelectSupportItem.css` files.

### Check your installation

Component files go in `src/zerone/` and assets go in `public/assets/zerone/`. Use `status` to see the edition, installed components and any modified or missing tracked files. Continue at [Render your first component](#3-render-your-first-component) to try `Button`.

```sh
npx zerone status
```

### Switch editions

From your app folder, run the command for the edition you want to switch to.

```sh
# Switch to Zerone 2.0
npx zerone switch --edition 2.0

# Switch to Zerone 2.0 Lite
npx zerone switch --edition 2.0-lite
```

The CLI previews the changes, asks for confirmation, and saves the previous files and installation record in `.zerone/backups/switch-*/`. A selective installation keeps its component selection. Formatting-only changes to CSS and TSX are accepted when the CLI can verify the original file against the installation record. If a file would be replaced or removed and the CLI finds a content change or cannot verify the original, it stops and lists the conflicts.

### Move assets from an existing installation

Refresh the CLI, then run `npx zerone update --all --edition 2.0` or `npx zerone update --all --edition 2.0-lite` for the edition you use. Review the list and confirm to install the new asset folder and back up the unchanged Zerone assets removed from their old locations. Local edits and app-owned assets at the old paths are preserved. Switching editions also migrates the assets.

### Upgrade the CLI and installed source together

Run this from an npm project that already has Zerone installed:

```sh
npx zerone upgrade
```

This checks the latest stable GitHub Release and detects your edition. When the release adds components or tokens, the CLI lists them and asks separately whether to include each category. A category with no additions needs no answer. If you skip something, the CLI defers any update that depends on it.

The CLI compares existing tokens against the original edition and updates values that still match. It keeps customized values and saved renames. The CLI package and other eligible file updates remain part of the usual upgrade confirmation. Review the final plan and confirm once to apply it. Backups are saved under `.zerone/backups/upgrade-*/`.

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

#### Update the whole installation

Use `--all` to check your installation. Full installs are checked against the entire edition. Selective installs are checked against the selected components and their dependencies.

**Zerone 2.0**

```sh
npx zerone update --all --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npx zerone update --all --edition 2.0-lite
```

Review the list and type `y` once to confirm all changes. The CLI saves the replaced files in one `.zerone/backups/update-*/` folder, using the same relative paths as in your app. To restore a file, copy its backup to the original path.

For a full install of either edition, `update --all` lists the old `src/zerone/zerone-library.md` for removal when it matches the original CLI copy. After confirmation, the CLI backs up the file before removing it. An edited copy is preserved even with `--overwrite`.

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

This syntax requires a CLI newer than `v1.1.0`. On `v1.1.0`, pass old and new paths as consecutive pairs and add `--apply` to confirm and apply the changes.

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

Add `--dry-run` to preview. The CLI backs up the CSS and installation record, restores required dependencies, applies saved renames and preserves existing declarations. For a previously customized value, refer to the backup from the prune. To restore a component, use `npx zerone add <component>`.

## Text styles

If your download includes `zerone-typography.css`, import it once after `zerone-tokens.css` from the same edition. The Web scale gives native `h1` through `h5` their default heading styles. Add `text-display-1` or `text-display-2` for display text. Use `body-sm`, `body-md`, `body-lg`, or `body-xl` on body text.

```tsx
export function PageIntro() {
  return (
    <header>
      <h1 className="text-display-1">Account settings</h1>
      <p className="body-md">Manage your profile and preferences.</p>
      <h2>Profile</h2>
      <p className="body-sm">Only you can see your email address.</p>
    </header>
  );
}
```

For a heading with different semantic and visual levels, use the corresponding class, such as `<h2 className="h5">`. Use `text-body-md-extend-regular` for a Web preset, `text-app-body-lg-italic-medium` for an App preset, and `text-component-web-button-small` for a component preset. Use `allcaps` in uppercase variants, such as `text-body-md-allcaps-semibold` or `text-app-body-md-allcaps-semibold`.

## For AI agents

The [Zerone Agent Skill](skills/zerone/SKILL.md) guides coding agents through finding an app's edition, reading component APIs, and using the tokens the app already ships. Use the `skills/zerone/` folder copied by `zerone init` or get it from the [Skill Bundle on Develop](https://zerone-design-system-site.vercel.app/develop/#for-ai-agents). Keep the whole `zerone` folder intact.

| Agent | How to register the skill |
| --- | --- |
| Codex | Copy the folder to `.agents/skills/zerone/` at your project root. |
| Claude Code | Copy the folder to `.claude/skills/zerone/` at your project root. |
| Claude web or desktop | Upload the Skill Bundle ZIP in **Customize → Skills → Upload a skill**. |

After updating component exports, run `npm run generate:skill` to refresh the component catalog. Maintain the [token references](skills/zerone/references/) with changes to the edition CSS.

## Development

Use Node.js 24. Run `npm ci`, `npm run check`, and `npm test` to type-check and bundle both editions and smoke-test their React rendering. See [contributing](CONTRIBUTING.md) for the edition and asset conventions.

## License

Zerone's original code and documentation are available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for redistributed material.
