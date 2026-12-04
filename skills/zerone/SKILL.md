---
name: zerone
description: Build, theme, or review React and TypeScript interfaces with Zerone 2.0 or 2.0 Lite. Use when adding Zerone to an app, selecting library components and variants, or applying its color, typography, layout, and accessibility rules.
license: MIT
---

# Zerone Design System

## Overview

Zerone provides React and TypeScript component source, CSS custom properties, and typography styles for responsive web interfaces. The Web and App type scales serve different layouts. The App scale does not imply a native React component SDK.

Find the application's edition by tracing the imported `zerone-tokens.css` and component modules. **2.0** has Global, Alias, and Component tokens. **2.0 Lite** has Global and Alias tokens. Preserve the installed edition and its public API. For a new app, use the requested edition or present the choice when it affects customization.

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

Use the local Lucide integration and match the component's icon slot, size, and color. Add an accessible name to icon-only controls and hide decorative icons from assistive technology.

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
