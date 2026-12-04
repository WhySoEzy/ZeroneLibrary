# Spacing and layout

- Use `--space-inset-*` for padding and `--space-gap-*` for spacing between items or groups. Read [Alias tokens](alias-tokens.md) for supported values. Prefer tighter gaps within a labeled control and wider gaps between independent sections.
- Use existing radius, stroke, and elevation values from the same token reference. Reserve elevation for meaningful layering such as a floating menu. Match borders to the surface and use separators when they clarify boundaries.
- Use flexible columns and constrain readable text widths. Let groups wrap, move secondary actions below primary content, and check long labels without relying on clipping.
- Treat the project's breakpoint and container conventions as the implementation contract. Zerone's Web grid reference uses large at ≥1366px, medium at ≥1024px, small at ≥768px, and extra small below 768px as device ranges. The reference App grid illustrates four columns with 16px margins and gutters in a 375px frame. Use platform-provided safe area insets in actual applications.

For a settings page, use a header followed by groups of related settings. Collapse side-by-side groups to one column when controls and labels stop fitting. Keep keyboard order aligned with the reading order.
