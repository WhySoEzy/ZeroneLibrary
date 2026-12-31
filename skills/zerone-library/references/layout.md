# Spacing and layout

- Use `--space-inset-*` for padding and `--space-gap-*` for spacing between items or groups. Read [Alias tokens](alias-tokens.md) for supported values. Prefer tighter gaps within a labeled control and wider gaps between independent sections.
- Use existing radius, stroke, and elevation values from the same token reference. Reserve elevation for meaningful layering such as a floating menu. Match borders to the surface and use separators when they clarify boundaries.
- Use flexible columns and constrain readable text widths. Let groups wrap, move secondary actions below primary content, and check long labels without relying on clipping.
- Treat the project's breakpoint and container conventions as the implementation contract. Zerone's Web grid reference uses large at ≥1366px, medium at ≥1024px, small at ≥768px, and extra small below 768px as device ranges. The reference App grid illustrates four columns with 16px margins and gutters in a 375px frame. Use platform-provided safe area insets in actual applications.

For a settings page, use a header followed by groups of related settings. Collapse side-by-side groups to one column when controls and labels stop fitting. Keep keyboard order aligned with the reading order.

## Choose the layout before building

Use a supplied design reference or the project’s established conventions first. For open choices, propose the visual style and content width together. Apply the default grid and gutters unless the user wants custom settings.

| Breakpoint | Full-width grid | Gutter | Left and right margin |
| --- | --- | --- | --- |
| Desktop | 12 columns | `1.5rem` (`--space-gap-24`) | `2.5rem` (`--space-inset-40`) |
| Tablet | 8 columns | `1rem` (`--space-gap-16`) | `1.5rem` (`--space-inset-24`) |
| Mobile | 4 columns | `1rem` (`--space-gap-16`) | `1rem` (`--space-inset-16`) |

For centered desktop content, use a `75rem` (1200px at the default root size) maximum width for the main content inside a section. Apply the `2.5rem` side spacing on the section wrapper as inline padding so content stays away from viewport edges when the viewport narrows. Full-width content uses the available width inside the grid margins. Follow the chosen design or project breakpoints for when the grid changes.

## Fit components in Flex and Grid

- Put `min-width: 0` on the flex or grid **item** that must shrink when a child has a long label, an intrinsic width, or its own default width. This is often the immediate wrapper around the control. Keep fixed-size icons and selection controls at their intrinsic size.
- Use `minmax(0, 1fr)` for flexible grid tracks whose contents could otherwise force the tracks wider than the grid. For example, `grid-template-columns: repeat(2, minmax(0, 1fr))` keeps two columns evenly shrinkable. Change column count when content needs more room.
- If a component's default width exceeds its container, use the installed component's fluid or full-width option when available. Otherwise, give its outer element `max-width: 100%` through an app-level class so it can keep its preferred width when there is room. Use `width: 100%` when it should fill the column. A wrapper alone cannot shrink a fixed-width child. If the component still has a larger minimum width, use a supported smaller layout or reflow its parent. For content that needs to stay wide, such as a table, keep horizontal scrolling inside its own container.
- Keep desktop dimensions and alignment on tablet and mobile where the content still fits. Menu items remain `width: 100%` within the expanded [sidebar](component-selection.md#responsive-sidebar-navigation), including in overlay mode.

## Nested component spacing

Before nesting components, inspect both layers' padding, margins, gaps and sizing. Assign each intended inset to one layer. For example, if a table already provides cell padding, check whether the enclosing card needs additional padding around the table. Preserve the child's internal layout and remove unnecessary wrappers.

Use [supported composition options](component-usage.md#preserve-behavior-when-composing) to keep full-width children aligned with the intended content edges. Recheck the available width when a breakpoint adds or changes a parent container.

## Content-driven sizing

Let forms, cards, modals, drawers and bottom sheets grow or shrink with their content unless the design requires a fixed or minimum height. Preserve the intended spacing between the last field and footer actions as fields, help text and validation messages change.

Avoid reserving space for closed dropdowns, tooltips or popovers. When opened, fit the floating surface to the available space above or below its trigger, accounting for clipping ancestors and fixed actions. Constrain the overflowing region with `max-height` and internal scrolling. Let short lists shrink to their contents.

## Truncate overflowing text where appropriate

Fix the width constraint first. Use single-line ellipsis on a bounded text element when a short preview is enough and users can still access the full text. Apply `overflow: hidden`, `white-space: nowrap`, and `text-overflow: ellipsis` on the text element, with a shrinkable wrapper where needed. For an overlong TextInput value, use the installed field behavior for the unfocused preview if it fits the use case. Preserve the full value, caret movement, and horizontal scrolling while editing. Let essential text such as instructions and validation errors wrap.

## Scrollbars for Zerone style

Match the Zerone dev sidebar on scrollable app surfaces. Use a thin scrollbar with a transparent track, a fully rounded thumb using `--border-base-primary`, and hidden arrow buttons where supported. Use `0.25rem` for the scrollbar width or height where the browser supports explicit styling. Elsewhere use `scrollbar-width: thin` and `scrollbar-color: var(--border-base-primary) transparent`. Keep the region scrollable with touch, mouse, and keyboard and respect forced-colors settings.

Position the scrollbar at the outer edge of the scrollable surface so that the content's intended padding separates it from list rows, cards, or grids. Keep the full content width and symmetric padding unchanged whether the scrollbar is present or absent. Use native overlay scrollbars where available. When a classic scrollbar consumes layout space, account for its actual occupied width within the edge padding, or use a separate accessible overlay track if needed. Avoid assuming that every browser uses the same scrollbar width.

For tables, galleries, and other panels with fixed headers, search controls, or toolbars, give the overflow region to the content list. Start the scrollbar below the fixed controls and preserve the alignment of headers and body columns during horizontal scrolling. Check the layout on desktop, tablet, and mobile with overflowing content and after filtering or removing enough items to eliminate the scrollbar.
