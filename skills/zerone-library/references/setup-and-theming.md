# Setup and theming

## Choose a working mode

Use the language of the user's latest conversational request for the question, options, descriptions and summary. Follow explicit language preferences and language changes. Ignore pasted code, reference copy and product names when detecting language. Keep technical identifiers intact. Decide product copy language separately.

For a new build with no clear preference, ask only “How would you like to work together?” first. Offer these choices in the user's language and wait.

- **Guided (non-dev)** — You focus on features and appearance. I handle setup.
- **Designer who codes** — You choose how much of the design system and technical setup to control.
- **Developer** — We decide the stack, integration and implementation details together.
- **Decide for me** — I choose suitable defaults and explain them briefly.

Delegation applies only to choices entrusted to you. Do not assume preferences from job titles, language or previous projects. Remember the choice in this project's conversation, switch on request and keep the same quality checks across modes.

Use the host's interactive question control when available. Otherwise send numbered options in chat and accept free text. Wait for replies before acting on unresolved required decisions. In unattended runs, report missing input and stop before setup unless defaults were authorized. For a questionnaire trial, stop after summarizing the choices.

Read the brief, existing app and supplied references first. Treat the questions below as a bank. Ask only unresolved, relevant questions, usually 2–5 at a time. Ask a single branching question first when it determines the next batch. Accept custom answers. Reveal details only for selected topics. Combine a site and dashboard in one conversation. Carry answers across steps and revisit only affected decisions when the user changes direction.

Before setup, summarize the scope, chosen edition, design, languages, behavior and relevant technical decisions in the user's terms. Identify assumptions and resolve conflicts. Wait for confirmation if requested or if required choices remain. Do not scaffold, install or implement while waiting. An agreed plan needs no repeat approval. Apply the same accessibility, performance, maintainability, lean code and applicable public-page SEO checks across workflows.

### Edition choice

When an edition is needed, ask “Which edition would you like to use?” Give both descriptions equal prominence, with no preferred option. Both share the React component catalog, custom colors and fonts, and Light and Dark modes.

- **2.0** — Designed for full-scale products and long-term systems. Shared styles and detailed settings for individual components let teams scale the design system as the product grows.
- **2.0 Lite** — Designed for quick iterations, MVPs, landing pages and small to mid-sized teams. Shared styles simplify setup and can grow into a long-term system.

For design and developer workflows explain the layers: 2.0 uses Global → Alias → Component, Lite uses Global → Alias. Offer a recommendation based on the product only if requested, delegated or the user is unsure. Uncertainty alone still requires confirmation.

### Shared product questions

- Who is the product for? Which pages and tasks matter most? Offer concrete options from the brief. Include the [edition choice](#edition-choice) when open.
- What should the product look like? Use the [appearance and layout defaults](#defaults). Offer a centered area, full width, a different width for each surface, or a custom layout.
- Should the interface be light, dark, or support both? For both, clarify system preference, a manual switch and remembered choice only when relevant.
- Ask about [product languages](#product-languages) independently of the conversation language.
- How far should the main flow work? Illustrate a static design, interactive prototype, locally saved data or connected product using the user's task. Keep a static preview within its agreed scope.

### Product languages

Ask “Which languages should the product support?” Offer the conversation language only, English only, both with either as default, browser detection with a manual switch, or a custom list. Name the actual languages. Merge identical choices, especially when chatting in English. For an unspecified second language or custom list, clarify supported languages and default or fallback. Preserve existing localization conventions.

For multilingual interfaces, keep the selection consistent across pages, remember manual changes, and use a supported browser locale or the agreed fallback on first visit. Localize labels, messages, dates and numbers. In a static mockup show the requested language states without adding persistence. Verify text fit and switching where implemented.

### Guided

Use the shared questions in everyday language. Ask for a color or font only when customizing. Explain outcomes with examples. Handle the stack, directories, components, tokens and responsive implementation yourself.

### Designer who codes

If participation is unclear, ask “Which parts would you like to decide yourself?” Accept combinations and changes. Avoid skill-level labels.

- **Interface and experience.** Use the shared questions. Ask for visual references, the first thing people should notice, and how they should interact. Offer realistic choices for the main screen and flow. Handle implementation internally.
- **Interface and design system.** Include the interface questions and [token layers](#design-references-by-token-layer). Ask which groups to review, including an option to review all in sequence. Keep unselected defaults.
- **Design and engineering.** Include the design system and relevant [developer decisions](#developer). Ask only about remaining choices.
- **Flexible participation.** Propose a concrete approach and ask only about consequential tradeoffs as they arise.

### Design references by token layer

1. Ask which source to follow: Zerone defaults, Figma Variables and Styles, frames or components, brand guidelines, a website or screenshot, or manual values. Inspect supplied material before asking for missing values. Distinguish inferred visual matches from verified bindings.
2. **Global.** Which groups should follow the reference or change? Offer shared or separate display, heading and body families, size, weight, line height and tracking. Cover brand palettes (primary, optional secondary, tertiary or more), neutrals, spacing, radius, stroke and elevation. For advanced customization, separate group naming from values. Distinguish changing a scale from selecting an existing value for a specific control. Defer the latter to the component step.
3. **Alias.** How should surfaces differ? Where should brand colors apply to text, icons and actions? Which semantic roles convey status? Keep or adjust Light/Dark mappings? Use visible examples from the product.
4. **Components and layout.** Ask about anatomy, variants, sizes, shapes and interaction states. Only in 2.0 offer component-specific token mappings. In Lite use shared roles and supported variants. Confirm custom columns, margins and gutters if requested. Ask how navigation, filters or content should adapt on tablet and mobile when useful. Include any deferred component decisions.

### Developer

Use the shared questions and preserve existing conventions. Offer the following only for relevant open decisions. A developer can opt into the [design system questions](#design-references-by-token-layer).

- **Setup.** Existing app, Vite React TypeScript, Next.js or another compatible stack? Which [package manager](cli.md#choose-the-package-manager) (npm, pnpm, Yarn or Bun)? Full source via `init` or selected components via `add`? Default directory or custom path?
- **Design.** Which design reference, token configuration (defaults, custom or mapped), group names and responsive rules? Which theme management and existing i18n integration should be retained?
- **Architecture.** Existing conventions, framework defaults or feature folders? Framework routing or custom routes? Mock data, local storage, API or backend? Client rendering, server rendering, static generation or prerendering where supported?
- **Delivery.** UI, prototype, frontend integration or full stack? Which existing, default or custom test, lint and quality tools should apply?

### Defaults

- **Appearance.** For an open brief, offer the default Zerone style (Inter and the installed brand colors) or the user's colors and fonts. Accept a reference or a simple description. Confirm a proposed match if exact branding matters. Preserve established styling unless asked to change it.
- **Layout.** Use the [default grid and gutters](layout.md#choose-the-layout-before-building) automatically. Describe full width or a centered reading area when that choice affects the result. Ask about numeric settings only for custom layout work.
- **Advanced options.** In all modes, keep the installed path and token names, or use `src/zerone` and `Color/primary` on a fresh install. Ask about a [custom directory](cli.md#managed-paths) or [group rename](theming.md#rename-the-global-brand-palette) only if the user wants advanced configuration or requests that change. Resolve each independently. A custom color or font alone needs neither question.

## Start a new project

Locate the actual package in a monorepo. Check for an existing app, a lockfile and an installed CLI before scaffolding. Keep the existing framework and package manager. Follow the [package manager table](cli.md#choose-the-package-manager) throughout. The examples assume npm. Avoid a second lockfile. Check Node compatibility with the chosen tooling.

For a new app with no framework specified, use the Vite React TypeScript template in a new folder. Substitute the chosen project name in both commands. Use `.` instead of `my-app` only in an intentionally empty app root and omit `cd` in that case.

```sh
npm create vite@latest my-app -- --template react-ts --no-interactive
cd my-app
npm install
```

For pnpm use `pnpm create vite@latest`, for Yarn use `yarn dlx create-vite@latest`, and for Bun use `bun create vite`. Keep the project name, omit npm's extra `--` before `--template`, and run the matching tool's `install` inside the new app.

Keep the app entry and replace only starter UI and conflicting starter demo styles. Preserve existing work. Confirm the [edition](../SKILL.md#confirm-the-edition-before-building) before installing the library.

## Set up an edition

Start with a React and TypeScript app that supports CSS imports. Run the following commands from the folder containing the app's `package.json`. If the app already uses Zerone, use its installed files and edition. The Agent Skill provides these instructions. The Zerone CLI installs the component and token files into the app.

If the project has no installed edition and the user has yet to choose one, follow [Confirm the edition before building](../SKILL.md#confirm-the-edition-before-building) before running the commands below.

| Edition directory | Token layers |
| --- | --- |
| `editions/2.0/` | Global, Alias, Component |
| `editions/2.0-lite/` | Global, Alias |

### Install with the CLI

[Resolve the latest stable release and install the CLI](cli.md#resolve-the-stable-release). If installation fails, follow [download recovery](troubleshooting.md#recover-an-installation) before changing sources. Check the installed version before continuing. Choose one option based on scope. Prefer full for broad prototypes and selective for a few screens or controls. Keep an existing selective installation selective. For the full edition, run:

```sh
npx zerone init --edition 2.0
```

For selected components with their dependencies, run:

```sh
npx zerone add button modal --edition 2.0
```

Use `2.0-lite` in either command for Lite. By default, the CLI copies component and CSS files to `src/zerone/` and bundled assets to `public/assets/zerone/`. Accept the default path or pass the approved [custom path](cli.md#managed-paths) with `--path`. Run `npx zerone status` to verify the installation and substitute the actual folder for `./zerone` in the imports below. Keep one edition per app because the two editions share selectors and token names.

### Register the Agent Skill

Skip this step if already registered. For the standalone install commands and personal scope, see [Skill installation](cli.md#install-or-refresh-the-skill).

`zerone init` copies the skill into `skills/zerone-library/`. You can also get the same skill folder from the [Skill Bundle on Develop](https://dev.zeronelibrary.space/develop/#for-ai-agents). To make the skill discoverable, copy the whole `zerone-library` folder to your agent's skill directory at the app's repository root.

| Agent | Project skill path |
| --- | --- |
| Codex | `.agents/skills/zerone-library/` |
| Claude Code | `.claude/skills/zerone-library/` |

`npx zerone upgrade` refreshes registered copies in both locations, including in apps installed with `zerone add`. It preserves edited and app-owned files.

For a standalone Skill, run `npx -y @zeronelibrary/cli@latest skill update` for the shared copy or `npx -y @zeronelibrary/cli@latest skill update claude` for Claude Code. Review the latest stable release changes before confirming. The CLI backs up replaced files and skips local edits.

### Render a first component

Apply any [project branding](theming.md#apply-project-branding) first. Load Inter or the chosen fonts with the required weights. Import tokens, typography, then product CSS once at the app entry point. This example assumes `App.tsx` is in `src/`. If the styles are loaded elsewhere, reuse those imports.

```tsx
import './zerone/zerone-tokens.css';
import './zerone/zerone-typography.css';
import { Button } from './zerone/Button';

export default function App() {
  return <Button type="button">Continue</Button>;
}
```

Run the app's available type check or build. Start the app and check the rendered Button, computed font, theme colors and asset requests. Follow [troubleshooting](troubleshooting.md) if anything fails. For an existing app with manually copied Zerone files, keep both CSS and TSX from the same edition, preserve sibling imports and resolve asset paths against the app's public directory. The Skill Bundle includes reference CSS in `assets/2.0/` and `assets/2.0-lite/`. Use the app's installed files when checking its component APIs and token bindings.

## Use theme tokens

Use semantic Alias tokens for application surfaces and component states, and follow the component's own CSS for targeted customization. In Full 2.0, a component stylesheet may reference Component tokens. In Lite, use the Global and Alias layers it ships.

Use the `Bg/surface` aliases for surfaces in both editions. For example, `Bg/surface/primary` is `--bg-surface-primary` in CSS. Check both themes when changing the role or value of a token.

Set `data-theme="light"` or `data-theme="dark"` on `<html>` to force a mode. Removing the attribute follows the OS preference. If the app already persists a choice, apply it using the app's existing theme initialization.

Import `zerone-typography.css` after the token stylesheet. Use native `h1`–`h5`, `.text-display-1` through `.text-display-3`, and `.body-sm` through `.body-xl`. Read the stylesheet for named App, Web and component variants. See [Typography](typography.md#customize-the-font-family) for the shared font family, role overrides, and font loading.

## Hand off the result

Lead with what works and how to try it. For a running app give the verified preview link and one useful interaction to check. Distinguish sample data and local behavior from live services. Summarize [checks and unresolved issues](implementation-audit.md) in the user's language. For theme changes, cover the palette and font, renames, new tokens or remaining overrides and their purpose. Explain these through their visible effects in guided mode.

- **Guided.** Describe what changed visually, what you corrected, what still affects the user and any decision needed. For instance, “The new color appears on the main buttons. The site uses a fallback font because the brand font file is missing.” Avoid raw logs and internal names unless requested.
- **Designer who codes.** Summarize reference mappings, differences and states to review.
- **Technical.** Include the edition, relevant paths and components, meaningful commands and results, and remaining limitations. Flag any mismatches between the approved design and the rendered result.

Keep the summary proportional to the work. Offer technical detail on request in any mode.
