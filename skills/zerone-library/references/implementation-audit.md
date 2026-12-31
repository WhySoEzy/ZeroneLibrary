# Implementation audit

## Composition review

1. For each changed control, compare the installed signature with its [recipe](component-usage.md#component-recipes) or `zerone info <name> --json`. Use the installed edition and paths. Check direct children, slots and data-driven groups before adding wrappers. For repeated items, including arrays rendered with map, first check for a group export or an items prop.
2. Identify who owns each gap. The item owns internal padding, the group owns sibling spacing, and the page owns spacing between sections. A slot such as Modal's footer can already space actions. Avoid an extra wrapper that breaks direct-child styles, duplicates spacing or limits the available width.
3. Run [doctor with UI checks](cli.md#ui-diagnostics) on the consuming app and examine the actual JSX for each finding. With an older CLI, use its regular doctor and inspect composition manually. Check dynamic children and custom imports even if the scan is clean.
4. In the rendered product, measure the distance between adjacent bounding boxes and compare it to the resolved token. Check the outer items rather than nested text. Inspect parent and child widths, header alignment, menu clipping and focus rings under the app's global CSS. Repeat on narrow and wide screens in both themes. Test the relevant open, focused and disabled states.
5. Fix unintended deviations within the requested scope and rerun the affected checks. Preserve intentional product choices. Do not suppress findings to obtain a clean result. Resolve errors and review every warning and suggestion before calling the UI verified. If a check is unavailable or blocked, distinguish it from a pass. Summarize the user-visible effect and remaining limitations in plain language. Do not ask the user to debug component internals.

Review the changed UI against the [component map](component-selection.md) and the actual installed edition. For implementation tasks, correct avoidable deviations and rerun affected checks before delivery. For review-only requests, report findings without editing.

## Inspect the implementation

- Trace each visible control to its import and rendered states. Check native inputs, selects, buttons, tables, dialogs, SVGs and third-party widgets against the catalog. Replace avoidable duplicates, including generic controls standing in for specialized ones. Preserve semantic wrappers, original artwork and app-owned integration such as focus management around an inline surface.
- Inspect the diff for changes to shipped components, internal selectors, forced dimensions, padding and state overrides. Move routine app concerns to public props, supported theme bindings or responsive wrappers. Preserve pre-existing user changes.
- Review unused imports, added modules and assets. Check transitive dependencies, dynamic references and public paths before removing anything. Count direct uses separately from dependencies.

## Check styling

Inspect authored CSS, inline styles, SVG presentation and chart configuration. Compare literal values and local variables with the [resolved project tokens](theming.md#resolve-project-token-names). Remove styles that duplicate a component prop, preset or default. Use scoped classes for static app styles. Reserve inline values for runtime data such as measured positions or chart geometry.

| Area | Verify |
| --- | --- |
| Component state | Use supported props first. In 2.0 use the relevant Component token for a part or state. In Lite use the available Alias binding. |
| Surfaces, text, icons, borders and status | Choose semantic roles by purpose. Check foreground and background together in Light and Dark modes, including inverse surfaces. |
| Typography | Prefer a complete installed preset covering family, size, weight, line height and tracking. Check the computed font and semantic heading level. |
| Layout | Check inset, gap, radius, stroke, elevation and opacity tokens before using literal values. Keep layout constraints and SVG geometry in their documented units. |
| Overlays | Verify one backdrop using the [default overlay rules](../SKILL.md#default-zerone-style). For a [mobile website menu](component-selection.md#mobile-website-menu), check the opening edge, width cap and backdrop opacity in both themes. |

Apply the [token selection rules](theming.md#choose-an-existing-role). Check app CSS, TSX and theme objects for copied palettes, raw brand values and Alias overrides outside the [token file](theming.md#palette-and-theme-bindings). Trace the winning declaration for each suspect role in Light, Dark and OS-driven modes. Distinguish intentional artwork or data colors from UI colors before changing them. Compare the installed palette and family with the [requested values](theming.md#apply-project-branding).

## Product consistency and performance

- Scope page styles with CSS Modules or distinct app-owned classes. Keep only intentional shared rules global. Check resets, generic selectors and root variables for leaks. For a website and dashboard in one app, load each directly, then navigate both ways without reloading where supported. Compare computed styles before and after navigation, including overlays rendered outside the page root.
- Compare repeated actions, fields and states across related screens in both themes. Reuse brand roles, component variants and feedback for the same purpose. Preserve deliberate differences such as Web and App type scales or density.
- Run the [delivery checks](code-quality.md) for affected routes. Verify responsive image quality and transfer size, public metadata and indexing boundaries, and production code and loading costs. Remeasure after fixes.

## Visual checklist

Inspect the rendered screen against the user's brief, any design reference and the [visual design guidance](visual-design.md). For a targeted change, check the affected region in context. Skip inapplicable items. A successful build alone does not verify appearance.

- [ ] At first glance, can the user identify the main content and the next action, if any? Do secondary actions have less emphasis?
- [ ] Do headings, controls, icons and values line up? Are related items closer together than independent sections?
- [ ] Does each card, border or shadow clarify grouping or layering? Could a nested surface be removed without losing meaning?
- [ ] Is brand color used selectively? Are text, fields, selection and status easy to distinguish in both Light and Dark where supported?
- [ ] Are typography, density, headers, toolbars and filters consistent within each area?
- [ ] Does the screen support a realistic task with credible content? Check long values, missing data, empty states and chart labels, units and totals where applicable.
- [ ] Do transitions communicate state changes without delaying interaction? Does the result remain clear with reduced motion?
- [ ] Inspect desktop, tablet and mobile views. Check reading order, reachable actions, text wrapping, clipping and unintended horizontal scrolling.

After corrections, inspect the affected views again. Distinguish what you saw in the rendered UI from what you verified only in code.

## Hover checklist

Use [Hover and interaction feedback](visual-design.md#hover-and-interaction-feedback) to review app-owned interactions alongside the installed component states.

- [ ] Does each hover cue correspond to an actual action, leaving static content unchanged?
- [ ] For a clickable row or control, try its label, icon, center and inner edges including padding. Check cursor, hover, click and tap agree across the intended target. Verify gaps and disabled regions stay inert and nested actions fire only once.
- [ ] Does the hovered card remain distinct from its parent, especially on a grey surface?
- [ ] Is there space between the highlight edges and the first and last elements, including checkboxes, dates and icons?
- [ ] Do content alignment, dimensions and neighboring rows stay stable from default to hover, press and back?
- [ ] Can each nested action receive feedback independently? Move the pointer from the main target to a secondary action and check both click targets.
- [ ] Are text, icons and states legible in Light and Dark, with visible keyboard focus and usable touch controls without hover?
- [ ] Is one restrained cue enough? Remove redundant effects, preserve native Zerone states and check reduced motion.

## Responsive composition audit

- Compare effective content widths and edge spacing on desktop, tablet and mobile. Check [nested spacing](layout.md#nested-component-spacing) for stacked padding, margins or gaps that shrink full-width children. When alignment differs unexpectedly, inspect computed styles and bounding boxes for both parent and child.
- For [sidebar navigation](component-selection.md#responsive-sidebar-navigation), check that switching presentation preserves the menu structure and active state. Verify [footer sizing](component-usage.md#form-navigation-and-feedback-patterns) after collapsing and expanding. At a 16px root size, the 96px collapsed sidebar centers 40×40px menu items and a 76×40px switcher with 10px on each side. Measure both buttons in Light and Dark. Each should stay 36×36px with a centered 20px icon and a circular selected surface. Check for horizontal overflow separately.

## Interaction state audit

Exercise Focus, Typing, Filled, Error and Success where supported. Tab into an empty field, type, blur and refocus it. Compare the wrapper and native control for unintended overlapping outlines, borders, shadows or backgrounds. If they differ from the shipped states, trace computed styles, selector specificity and source order on both elements. [Scope the conflicting rule](component-usage.md#global-css-isolation) and repeat the interaction, including keyboard navigation.

## Dynamic content and overlay audit

- Compare [content-driven sizing](layout.md#content-driven-sizing) with fields or validation messages added and removed. Check the final field-to-action gap and confirm that opening and closing a floating menu leaves no unintended layout shift or blank space.
- Test default dropdowns with fewer than five, exactly five and more than five options. With room for five rows, verify that the sixth requires scrolling. Repeat on a short viewport. Check that the menu stays clear of fixed actions and the last enabled option is reachable by pointer, touch scrolling and keyboard.
- Test dialogs opened by a click and by Enter through a real loading state. Remember the opener before it can become disabled or unmount. Follow the [modal keyboard rules](accessibility.md). After Escape or close, check the actual focused element once rendering settles. Restore the re-enabled opener or a logical visible alternative if it disappeared. Treat focus falling to the document body as a failure.

## Business rules and boundary cases

For each changed flow, derive expected results from the product's rules and verify them against the UI and any saved state. Use deterministic examples and the app's existing test tools. For static mockups review the sample data and depicted states only.

- For bookings, schedules or renewals, test month ends, February 29, year rollover and local midnight. Clarify whether a period ends on the last valid day or rolls forward. Check timezone conversions for date-only inputs.
- For forms, quotas and totals, exercise empty or invalid values, exact limits and values just outside them. Test duplicate submission and failure followed by retry. Verify a rejected action leaves prior data intact and a successful one is counted once.

## Verify and report

- Compare the final diff to the starting tree. Confirm that user edits, managed paths, renamed tokens and app-specific overrides survived. Report skipped files and unresolved conflicts. For maintenance, follow [safe updates](cli.md#protect-work-in-progress).
- For default styling, check the [default rules](../SKILL.md#default-zerone-style) against computed sizes, spacing, state colors, inverse fields, overlays, icon strokes and typography. For custom styling, check the user's design at each relevant width and preserve keyboard and touch behavior.

- Confirm imports, props, fonts and assets resolve. Run the app's available type check, build and relevant tests.
- After building, [check all renamed tokens](theming.md#verify-token-references) and verify every Zerone token used by the changed UI against the declarations loaded in its scope. Include dynamically constructed names and follow each binding to its value in Light and Dark. Check computed styles for stale names hidden by CSS fallbacks. Fix unresolved references using the project's current names and repeat the affected checks. Report any unverified bindings.
- Exercise changed controls by keyboard and pointer, including focus visibility, accessible names, disabled behavior and validation messages. Associate help and errors with their fields. Check opening, dismissal and focus return for overlays.
- Inspect narrow and wide layouts with long content, open menus and relevant loading, empty, success and error states. Check for clipped controls and unintended page scrolling.
- Use the [handoff guide](setup-and-theming.md#hand-off-the-result). Explain remaining custom UI and its purpose.
