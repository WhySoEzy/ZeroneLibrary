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
npm i -D "WhySoEzy/ZeroneLibrary#v1.1.5"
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

Continue with the [Develop guide](https://zerone-design-system-site.vercel.app/develop/) to install selected components, configure your app, render your first component, and explore CLI commands for updates and token management.

If your app imports `TreeSelectSupportItem` from `./TreeSelectSupportItem`, import it from `./TreeSelect` after updating. `npx zerone add tree-select` installs the merged component for your current edition. Once your app uses the new import, you can remove any old `TreeSelectSupportItem.tsx` and `TreeSelectSupportItem.css` files.

## Text styles

After installing Zerone, import `zerone-tokens.css` followed by `zerone-typography.css` once at your app entry point. Use both files from the same edition. See [Typography](https://zerone-design-system-site.vercel.app/typography/) for the Web and App scales, CSS presets, and usage examples.

## For AI agents

The [Zerone Agent Skill](skills/zerone/SKILL.md) helps coding agents use the components and tokens from your installed edition. Use the `skills/zerone/` folder copied by `zerone init`, or get the bundle and setup instructions from [Develop](https://zerone-design-system-site.vercel.app/develop/#for-ai-agents). Keep the whole `zerone` folder intact.

| Agent | How to register the skill |
| --- | --- |
| Codex | Copy the folder to `.agents/skills/zerone/` at your project root. |
| Claude Code | Copy the folder to `.claude/skills/zerone/` at your project root. |

## Contributing

Use Node.js 24. Run `npm ci`, `npm run check`, and `npm test` to type-check and bundle both editions and smoke-test their React rendering. See the [contribution guide](CONTRIBUTING.md) for edition, asset, and Agent Skill conventions.

## License

Zerone's original code and documentation are available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for redistributed material.
