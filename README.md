# Zerone Library

Zerone is a copy-and-paste React design system with TypeScript components, plain CSS, and light and dark design tokens. The [Zerone documentation website](https://github.com/WhySoEzy/ZeroneDev) has its own repository.

| Edition | Tokens | Source | Figma |
| --- | --- | --- | --- |
| 2.0 | Global, Alias, and Component | [React, CSS, and tokens](editions/2.0) · [Global tokens](skills/zerone/references/global-tokens.md#20) | [Zerone 2.0](https://www.figma.com/community/file/1420604836785710311/zerone-library-2-0) |
| 2.0 Lite | Global and Alias | [React, CSS, and tokens](editions/2.0-lite) · [Global tokens](skills/zerone/references/global-tokens.md#20-lite) | [Zerone 2.0 Lite](https://www.figma.com/community/file/1501123476616291541/zerone-library-2-0-lite) |

Both editions use the same React source and have their own stylesheets. Choose one edition per app because the token names and CSS selectors are shared.

## Quick start

Use an existing React + TypeScript app that supports CSS imports. Your app keeps its own dependencies and build commands.

### Create a test app (optional)

If you already have a React + TypeScript app, open its folder and go to [Install the CLI once](#install-the-cli-once). Otherwise, create an app with Vite. Copy and run each command separately so you can replace `zerone-test` in the first two commands before pressing Enter. [Vite setup guide](https://vite.dev/guide/#scaffolding-your-first-vite-project)

```sh
npm create vite@latest zerone-test -- --template react-ts --no-interactive
```

```sh
cd zerone-test
```

```sh
npm install
```

In VS Code, open the folder you just created with **File → Open Folder**. Check that `package.json` and `src/` appear next to each other in the Explorer. Run the Zerone commands from that folder.

### Install the CLI once

From the folder containing your app's `package.json`, add the CLI as a development dependency. After this step, run Zerone commands with `npx zerone`.

```sh
npm i -D "WhySoEzy/ZeroneLibrary#v1.1.6"
```

To install a newer stable CLI, use its published tag in the install command. [Latest Zerone release](https://github.com/WhySoEzy/ZeroneLibrary/releases/latest)

### Choose how to install Zerone

Choose 2.0 for Global, Alias and Component tokens, or 2.0 Lite for Global and Alias tokens. Choose one edition per app and one of the installation options below.

#### Install a full edition

Use `init` to install the full component library, styles, assets and [Agent Skill](https://dev.zeronelibrary.space/develop/#for-ai-agents).

**Zerone 2.0**

```sh
npx zerone init --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npx zerone init --edition 2.0-lite
```

The CLI copies source to `src/zerone/`, assets to `public/assets/zerone/`, and the Agent Skill to `skills/zerone/`. Rerunning `init` skips identical files and reports conflicts before copying. [Agent Skill setup](https://dev.zeronelibrary.space/develop/#for-ai-agents)

#### Install selected components

After installing the CLI, use `add` to start with just the components you need. You can skip the full edition install.

Choose an edition and replace `button modal` with the component names you want, separated by spaces. Use `npx zerone list --edition 2.0` or `npx zerone list --edition 2.0-lite` to look up names. The CLI copies your selected components with their required dependencies, tokens and typography.

**Zerone 2.0**

```sh
npx zerone add button modal --edition 2.0
```

**Zerone 2.0 Lite**

```sh
npx zerone add button modal --edition 2.0-lite
```

The CLI remembers your edition, so you can omit `--edition` when adding more components later.

Continue to Develop for app setup, your first component, updating or upgrading Zerone, using an older release, and managing components and tokens. [Zerone Dev guide](https://dev.zeronelibrary.space/develop/)

## Contributing

Use Node.js 24. Run `npm ci`, `npm run check`, and `npm test` to type-check and bundle both editions and smoke-test their React rendering. See the [contribution guide](CONTRIBUTING.md) for edition, asset, and Agent Skill conventions.

## License

Zerone's original code and documentation are available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for redistributed material.
