---
name: zerone
description: Build, theme, or review React and TypeScript interfaces with Zerone 2.0 or 2.0 Lite. Use when adding Zerone to an app, selecting library components and variants, or applying its color, typography, layout, and accessibility rules.
license: MIT
---

# Zerone Design System

## Overview

Zerone provides React and TypeScript component source, CSS custom properties, and typography styles for responsive web interfaces. The Web and App type scales serve different layouts. The App scale does not imply a native React component SDK.

**2.0** has Global, Alias, and Component tokens. **2.0 Lite** has Global and Alias tokens. Preserve the installed edition and its public API. For a new app, use the requested edition or present the choice when it affects customization.

## Check the project before coding

1. Find the app folder and read its `package.json`. Look for `.zerone/install.json` to identify the edition and tracked files. When the project already has the Zerone CLI installed, run `npx --no-install zerone status` from the app folder.
2. Trace the app's actual CSS and component imports to locate its Zerone files. This also works with manually copied source or a different folder layout.
3. Read the installed TSX props, stylesheet and token declarations before editing. Use the app's existing token names, custom values and component variants. For example, use `--color-bluesea-600` if the app renamed its Brand palette to `bluesea`.

## Confirm brand and typography

For a new app with no brand or font preferences, ask once whether to use Zerone's default brand color (`#6880F6`) and Inter or use the project's own color and fonts. If the user already specified one of these, ask only about the remaining choice.

For an existing app, read its theme configuration and keep the current brand and fonts. Ask about them only when the task calls for a theme change.

## Default Zerone style

When the user chooses the default Zerone style, use the default brand palette (`#6880F6`) and Inter.

- Use the installed Medium variant for inputs, buttons, and dropdowns. Its default control height is `2.5rem` (40px). Use the dimensions, padding, and layout defined by the installed component. Change them only when the user asks.
- Use the `Bg/surface/secondary` alias (`--bg-surface-secondary`) on hover for interactive items and cards. Keep the state styles defined by Zerone for named components.
- Center inline items vertically when they share one line. When text wraps, keep the icon, checkbox, or radio button aligned with the first line. Size it to that line height and keep it from shrinking or stretching across the full text block.
- Use white surfaces on grey backgrounds without a `Border/base/primary` outline unless the user asks for a border. Use the equivalent semantic surfaces in Dark mode.
- Use a black backdrop at 60% opacity in Light mode and 80% in Dark mode behind active drawers, modals, and bottom sheets. Use `--color-black-alpha-60` and `--color-black-alpha-80` for the backdrop across both editions.
- Set responsive containers and fields to `width: 100%` within their parent or grid column. Preserve the intrinsic sizing of controls such as icon buttons, checkboxes, and radios.
- Use corner radii of `1.5rem`, `1rem`, and `0.5rem` (24px, 16px, and 8px) for large, medium, and small cards or containers. Use `1.25rem` (20px) for container padding and gaps on desktop, and `1rem` (16px) on tablet and mobile. Use the installed spacing and radius tokens for those values.
- Write authored CSS lengths in `rem`. Keep the documented units for component props and SVG geometry.
- Cover Default, Hover, Pressed, and Disabled for interactive components. For fields such as Dropdown, ComboField, and TextArea, verify Default, Hover, Focus, Filled, Error, Success, and Disabled as applicable, using the installed component's state API and the corresponding TextInput patterns.

## Install Zerone in a new app

When asked to set up Zerone in an app that does not already use it, install the Zerone CLI once. Choose one edition and use `init` for the full library or `add` for selected components. Import `zerone-tokens.css` before `zerone-typography.css`, render a first component and run the app's available type check or build. Follow [Setup and theming](references/setup-and-theming.md) for the exact commands and imports.

## Design principles

- Build a clear hierarchy around the user's primary action. Group related content with alignment and spacing before adding borders or elevation.
- Compose existing components and variants. Keep responsive layout in the application and let the library own component visuals and interactions.
- Use semantic HTML and include loading, empty, error, and success states wherever the workflow needs them.

## Token architecture

Use Global tokens for primitive values and palette changes, and Alias tokens for roles such as surface, text, border, and icon. In 2.0, change a component-specific token when customizing only that component and its existing API cannot express the change. In Lite, use the Alias layer. Preserve token bindings and check the installed CSS for exact names.

## Color system

Use neutral surfaces, brand roles for primary actions, and support roles for status. Pair status color with text or an icon that conveys the meaning. Verify the foreground and its actual background together.

## Typography

Use the installed Web or App type scale for the matching layout. Choose roles by hierarchy. Keep semantic heading levels independent of visual classes and use the library's size, weight, line-height, and letter-spacing bindings.

## Spacing and layout

Use inset tokens for padding and gap tokens between items. Let grid or flex layouts reflow across breakpoints. Use the available radius and elevation tokens to distinguish surfaces, controls, and overlays.

## Component library

Read the installed TSX prop types, defaults, styles, and sibling imports before implementation. Use the component's supported variants and keep controlled state and callbacks with their documented owner. For example, use Button for an action or an `href` link, and TextInput for labeled single-line entry. Leave reusable styling and behavior in the library.

## Icon system

Use the `LucideIcon` component shipped with the installed Zerone edition. Match the component's icon slot, size, and color. Zerone outline icons use a stroke width of 1.5 in the SVG viewBox. Add an accessible name to icon-only controls and hide decorative icons from assistive technology. See [Icons](references/icons.md) if a selective install lacks the renderer.

## Theming

Use semantic aliases in the supported themes and test inverse specimens on their intended surfaces. Follow the application's theme initialization. If it uses the library defaults, `data-theme="light"` or `data-theme="dark"` on `<html>` forces a mode. Without it, the stylesheet follows the OS preference.

## Implementation guidelines

Copy source from the selected edition. Keep each TSX file next to its CSS and preserve its sibling dependencies. Import the edition's `zerone-tokens.css` once at the app entry. If your source includes `zerone-typography.css`, import it when using its classes. Use the application's import paths and keep the edition's asset paths valid.

## Accessibility

Check contrast, accessible names, keyboard operation, focus visibility, and focus return for overlays. Associate errors and help text with the relevant control. Preserve native semantics when styling or wrapping controls.

## Validation checklist

- [ ] Imports, props, and CSS tokens exist in the selected edition.
- [ ] Layout reflows on narrow screens and with long content.
- [ ] Changed states work with pointer and keyboard in the supported themes.
- [ ] Text, controls, and focus indicators are readable on the actual surfaces.
- [ ] The application's available type check, build, or relevant tests pass.

## References

When the reference folder is available, open the files relevant to the task. For the standalone download, use the rules above and verify details against the installed source.

| Task | Reference |
| --- | --- |
| Install, import CSS, or select the Lite edition | [Setup](references/setup-and-theming.md) · [2.0 Lite](references/zerone-lite.md) |
| Find primitive, semantic, or component-level values | [Global](references/global-tokens.md) · [Alias](references/alias-tokens.md) · [Component](references/component-tokens.md) |
| Change the brand or adjust light, dark, or inverse styling | [Theming and color roles](references/theming.md) |
| Choose type roles, spacing, grids, radius, or elevation | [Typography](references/typography.md) · [Layout](references/layout.md) |
| Find a component, prop, variant, pattern, or example | [Component catalog](references/components.md) · [Usage and examples](references/component-usage.md) |
| Choose icons or validate accessible interactions | [Icons](references/icons.md) · [Accessibility](references/accessibility.md) |
