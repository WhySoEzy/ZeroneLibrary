# Setup and theming

## Set up an edition

Start with a React and TypeScript app that supports CSS imports. Run the following commands from the folder containing the app's `package.json`. If the app already uses Zerone, use its installed files and edition. The Agent Skill provides these instructions. The Zerone CLI installs the component and token files into the app.

| Edition directory | Token layers |
| --- | --- |
| `editions/2.0/` | Global, Alias, Component |
| `editions/2.0-lite/` | Global, Alias |

### Install with the CLI

Install the CLI as a development dependency using the pinned command on [Develop](https://zerone-design-system-site.vercel.app/develop/) or in the [Zerone source README](https://github.com/WhySoEzy/ZeroneLibrary#install-the-cli-once). In the command below, replace `<release-tag>` with the recommended release tag before running it.

```sh
npm i -D "WhySoEzy/ZeroneLibrary#<release-tag>"
```

Choose one installation option. For the full edition, run:

```sh
npx zerone init --edition 2.0
```

For selected components with their dependencies, run:

```sh
npx zerone add button modal --edition 2.0
```

Use `2.0-lite` in either command for Lite. The CLI copies component and CSS files to `src/zerone/` and bundled assets to `public/assets/zerone/`. Run `npx zerone status` to verify the installation. Keep one edition per app because the two editions share selectors and token names.

### Register the Agent Skill

`zerone init` copies the skill into `skills/zerone/`. You can also get the same skill folder from the [Skill Bundle on Develop](https://zerone-design-system-site.vercel.app/develop/#for-ai-agents). To make the skill discoverable, copy the whole `zerone` folder to your agent's skill directory at the app's repository root.

| Agent | Project skill path |
| --- | --- |
| Codex | `.agents/skills/zerone/` |
| Claude Code | `.claude/skills/zerone/` |

### Render a first component

Import the styles once at the app entry point. This example assumes `App.tsx` is in `src/`. If the styles are loaded elsewhere, reuse those imports.

```tsx
import './zerone/zerone-tokens.css';
import './zerone/zerone-typography.css';
import { Button } from './zerone/Button';

export default function App() {
  return <Button type="button">Continue</Button>;
}
```

Run the app's available type check or build. For an existing app with manually copied Zerone files, keep both CSS and TSX from the same edition, preserve sibling imports and resolve asset paths against the app's public directory. The Skill Bundle includes reference CSS in `assets/2.0/` and `assets/2.0-lite/`. Use the app's installed files when checking its component APIs and token bindings.

## Use theme tokens

Use semantic Alias tokens for application surfaces and component states, and follow the component's own CSS for targeted customization. In Full 2.0, a component stylesheet may reference Component tokens. In Lite, use the Global and Alias layers it ships.

Use the `Bg/surface` aliases for surfaces in both editions. For example, `Bg/surface/primary` is `--bg-surface-primary` in CSS. Check both themes when changing the role or value of a token.

Set `data-theme="light"` or `data-theme="dark"` on `<html>` to force a mode. Removing the attribute follows the OS preference. If the app already persists a choice, apply it using the app's existing theme initialization.

Import `zerone-typography.css` after the token stylesheet. Use native `h1`–`h5`, `.text-display-1` or `.text-display-2`, and `.body-sm` through `.body-xl`. Read the stylesheet for named App, Web and component variants. See [Typography](typography.md#customize-the-font-family) for the shared font family, role overrides, and font loading.
