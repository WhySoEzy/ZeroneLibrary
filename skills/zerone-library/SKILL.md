---
name: zerone-library
description: Install, build, customize, maintain or review React and TypeScript apps using Zerone library 2.0 or 2.0 Lite. Use when adding Zerone to an app, selecting library components and variants, or applying its color, typography, layout, and accessibility rules.
license: MIT
---

# Zerone library

## Overview

Both editions use the fixed `zr-` prefix for component classes. Keep these names intact across TSX and CSS. Add project-specific classes through `className` where supported, for example `<Button className="checkout-submit">Pay</Button>`. Load application overrides after the component styles. Button includes all variants in Button.css. Use native interaction states in shipped CSS and keep simulated preview states in the docs site. Typography utilities such as `body-md`, CSS tokens, component imports and CLI names are unchanged. For an existing installation, review custom selectors and tests when upgrading, including any components skipped due to local edits.

Zerone is a community library for digital products across domains. It provides React and TypeScript component source, CSS custom properties, and typography styles for responsive web interfaces. The Web and App type scales serve different layouts. The App scale does not imply a native React component SDK.

Choose navigation, content and components from the current brief, user tasks and available space. Treat examples as illustrations. Choose a dashboard, sidebar, or KPI cards only when they fit the current product. Use the terminology of the product you are building.

## Start with the project

Inspect the workspace first. Use this skill, the user's project, the verified distribution and public documentation. Never assume access to a maintainer checkout, another user's setup or private tools. The packaged skill includes reference CSS for both editions. The app needs its own React components.

1. Find the app folder, package manager, lockfile, build scripts and React entry point. Follow [package manager selection](references/cli.md#choose-the-package-manager) for every command in this skill, including installs, builds, checks and upgrades. Translate the npm examples to the project's runner before executing them. Read its `package.json`. Look for `.zerone/install.json` to identify the edition and tracked files. When the project already has the Zerone CLI installed, run `npx --no-install zerone status --json` from the app folder once per work session. If `releaseCheck.available` is true, show the current and latest versions (include short commits for same-tag builds) and ask whether to run `upgrade`. Wait for explicit approval before upgrading. If declined, continue on the installed version without repeating the prompt. Missing or null availability means unknown. Never infer an update from a CLI/source mismatch or install a CLI just to check.
2. Trace the app's actual CSS and component imports to locate its Zerone files. If the saved folder is missing, use the read-only `status` suggestions and follow [path checks](references/cli.md#managed-paths) before any CLI write. Confirm the intended folder before syncing a manual rename.
3. Check the working tree and preserve in-progress changes. Read the installed TSX props and stylesheets. Before writing UI, [resolve project token names](references/theming.md#resolve-project-token-names) across all installed collections. The app's loaded CSS and theme overrides take precedence over every token name and value shown in this skill.

## Ask how to work together

For a new build, follow the [onboarding guide](references/setup-and-theming.md#choose-a-working-mode) in the user's current language. Resolve the workflow, ask only relevant questions including [product languages](references/setup-and-theming.md#product-languages), then summarize choices before setup. Skip onboarding for focused fixes, reviews and CLI-only work.

## Confirm the edition before building

Keep the installed or explicitly chosen edition. Otherwise present [both editions neutrally](references/setup-and-theming.md#edition-choice) and wait for a choice before installing or building, unless delegated. Never infer an edition or permission to switch from a working mode.

## Confirm brand and typography

Use the [onboarding defaults](references/setup-and-theming.md#defaults) for open design choices. For a custom palette or family, follow [project branding](references/theming.md#apply-project-branding) in the installed token file. A color or font change alone leaves token names and installation paths intact.

## Default Zerone style

Before composing a new screen or redesigning one, read [Visual design](references/visual-design.md). Resolve visual choices in this order: explicit user instructions, supplied design references, established product conventions, then Zerone defaults. Apply defaults only to open choices. For a targeted fix, preserve unrelated design decisions.

When the user chooses the default Zerone style, use Inter and the installed aliases for the primary brand role and its states so the UI follows the Light and Dark mappings.

- Use the installed Medium variant for inputs, buttons, and dropdowns. Its default control height is `2.5rem` (40px). Use the dimensions, padding, and layout defined by the installed component. Change them only when the user asks.
- Show up to five option rows at a time in a `Dropdown`. For longer lists, keep `scrollable` enabled and use an internal [vertical scrollbar](references/layout.md#scrollbars-for-zerone-style). Keep all options available. Show fewer rows when [space is limited](references/layout.md#content-driven-sizing).
- Place scrollbars at the scroll container's outer edge, with the intended content padding between the scrollbar and the items. Keep content width and padding stable when scrollbars appear or disappear. Keep fixed headers and toolbars outside the scrolling region. See [Scrollbar layout](references/layout.md#scrollbars-for-zerone-style).
- Keep the interaction states of installed Zerone components. For app-owned cards and rows, follow [Hover and interaction feedback](references/visual-design.md#hover-and-interaction-feedback). Match feedback to the actual click target and use a background only when it has room and stays distinct from its surroundings. Run the [hover checklist](references/implementation-audit.md#hover-checklist) in both themes.
- Center inline items vertically when they share one line. When text wraps, keep the icon, checkbox, or radio button aligned with the first line. Size it to that line height and keep it from shrinking or stretching across the full text block.
- Use white surfaces on grey backgrounds without a `Border/base/primary` outline unless the user asks for a border. Use the equivalent semantic surfaces in Dark mode.
- Use `--bg-overlay-primary` behind active drawers, modals, and bottom sheets (60% black in Light, 80% in Dark for 2.0 and 70% in Dark for Lite). Follow the [mobile website menu](references/component-selection.md#mobile-website-menu) exception for collapsed website navigation.
- Set responsive containers and fields to `width: 100%` within their parent or grid column. Preserve the intrinsic sizing of controls such as icon buttons, checkboxes, and radios.
- Use corner radii of `1.5rem`, `1rem`, and `0.5rem` (24px, 16px, and 8px) for large, medium, and small cards or containers. Use `1.25rem` (20px) for container padding and gaps on desktop, and `1rem` (16px) on tablet and mobile. Use the installed spacing and radius tokens for those values.
- Write authored CSS lengths in `rem`. Keep the documented units for component props and SVG geometry.
- Cover Default, Hover, Pressed, and Disabled for interactive components. For fields such as Dropdown, ComboField, and TextArea, verify Default, Hover, Focus, Filled, Error, Success, and Disabled as applicable, using the installed component's state API and the corresponding TextInput patterns.

## Install Zerone in a new app

Follow [new app setup](references/setup-and-theming.md#start-a-new-project) and [verify the distribution](references/cli.md#resolve-the-stable-release). Use `init` for a full installation or `add` for selected components. Follow [managed paths](references/cli.md#managed-paths). Import tokens before typography and verify a first rendered component. Preserve installed versions and paths during ordinary UI work.

## Choose components before writing UI

Read the complete [component catalog](references/components.md) for the selected edition, even on a selective install. If unavailable, inspect the full edition through the CLI or source. Follow [component selection](references/component-selection.md) to map every requested element to a specialized component, supported variant or composition internally. Read the relevant [recipes](references/component-usage.md#component-recipes) and inspect group, slot and spacing ownership before composing controls and add missing components within scope. Only custom-build verified gaps.

Keep layout and domain logic in the app. Preserve shipped source, component states and public APIs. Use semantic HTML, group related content around the primary action and cover loading, empty, error and success states where applicable.

## Style with installed tokens

Use the component API first, then Component tokens for local adjustments in 2.0. For app roles and Lite customization, prefer the current semantic Alias even if its name has changed. Preserve its bindings to Global primitives. Follow the [token selection rules](references/theming.md#choose-an-existing-role) before adding a variable or literal. Use complete Web or App typography presets independently of semantic heading levels.

Use neutral surfaces, brand actions and support roles with text or icons for status. Follow [Layout](references/layout.md) for responsive sizing, spacing, overflow and scrollbars.

## Icon system

Use named imports from `lucide-react` and the installed `ZeroneIcon` style wrapper. The legacy name-based `LucideIcon` API retains a broader catalog. Match the component's icon slot, size, and color. Zerone outline icons use a stroke width of 1.5 in the SVG viewBox. Add an accessible name to icon-only controls and hide decorative icons from assistive technology. See [Icons](references/icons.md) if a selective install lacks the renderer.

## Theming

Use semantic aliases in the supported themes and test inverse specimens on their intended surfaces. Follow the application's theme initialization. If it uses the library defaults, `data-theme="light"` or `data-theme="dark"` on `<html>` forces a mode. Without it, the stylesheet follows the OS preference.

## Keep product changes independent

Keep app-specific compositions, wrappers and scoped styles outside the managed component folder. Preserve sibling dependencies and asset paths. See [working examples](references/composition-examples.md).

For maintenance, read [CLI and update safety](references/cli.md) before changing the installation. Do not upgrade, switch, prune, rename or overwrite files as a side effect of building UI. Use [troubleshooting](references/troubleshooting.md) for setup and rendering failures.

## Before finishing

Run the [implementation audit](references/implementation-audit.md), including `doctor --ui` where supported, [business rules](references/implementation-audit.md#business-rules-and-boundary-cases), [image, SEO and performance checks](references/code-quality.md) and the [visual checklist](references/implementation-audit.md#visual-checklist). Correct findings in scope and recheck. Follow the [handoff guide](references/setup-and-theming.md#hand-off-the-result) and disclose any checks you could not complete.

## References

When the reference folder is available, open the files relevant to the task. If references are missing, verify details against the selected edition source.

| Task | Reference |
| --- | --- |
| Install, import CSS, or select the Lite edition | [Setup](references/setup-and-theming.md) · [2.0 Lite](references/zerone-lite.md) |
| Find primitive, semantic, or component-level values | [Global](references/global-tokens.md) · [Alias](references/alias-tokens.md) · [Component](references/component-tokens.md) |
| Change the brand or adjust light, dark, or inverse styling | [Theming and color roles](references/theming.md) |
| Plan screen hierarchy, density, actions and visual emphasis | [Visual design](references/visual-design.md) · [Visual checklist](references/implementation-audit.md#visual-checklist) |
| Choose type roles, spacing, grids, radius, or elevation | [Typography](references/typography.md) · [Layout](references/layout.md) |
| Find a component, prop, variant, pattern, or example | [Component catalog](references/components.md) · [Usage and examples](references/component-usage.md) |
| Choose icons or validate accessible interactions | [Icons](references/icons.md) · [Accessibility](references/accessibility.md) |
