# Visual design

Use these defaults for open design decisions in both editions. Follow the [project’s design priorities](../SKILL.md#default-zerone-style) and the installed component specifications. Keep product-specific composition and styling in app-owned files.

## Plan the screen

Before writing UI, identify the user's main task, the information they need first and the action they can take next. Sketch the reading order in terms of content. Choose [components](component-selection.md) to support that order. A read-only page may need no primary button.

- **Visual hierarchy.** Give the most important content a clear starting point. Use placement, grouping and type contrast before adding color. Keep supporting metadata near the value it explains. Preserve the same priorities as columns stack.
- **Action hierarchy.** Give each independent task one clear primary action when needed. Use a solid Button for the main action and lower-emphasis variants for alternatives. Keep row actions quiet and reserve destructive styling for genuine risk. Use specific verbs such as “Save changes”.
- **Content density.** Keep comparable data close together in dashboards and tables. Give forms and reading views more breathing room and a comfortable line length. Adjust composition before changing control sizes. Keep labels and critical values visible on narrow screens.

## Compose related content

- **Whitespace and alignment.** Use [layout tokens](layout.md) to keep a label close to its value and separate unrelated groups more clearly. Align headings, filters and content to shared edges. Check the space added by nested wrappers.
- **Cards and surfaces.** Use a card when a group has its own purpose, state or action. Let related rows share a surface. Prefer spacing or a divider to a card inside another card. Keep flat sections flat when their boundaries are already clear.
- **Typography.** Pick a small set of [type roles](typography.md) for headings, content and metadata. Repeat them for equivalent information. Use weight selectively so the eye can find key values. Keep important secondary text readable in both themes.
- **Color balance.** Start with neutral surfaces and readable text. Use the installed [brand aliases](theming.md) for primary actions, selection and meaningful emphasis. Pair status colors with a label or icon. Check inverse variants where a field blends into its parent.
- **Decoration.** Reserve elevation for overlapping layers. Avoid gradients, glow, glass effects, oversized shadows and ornamental icons unless the product direction calls for them. Remove decorative elements that compete with the task.

## Hover and interaction feedback

Identify what opens, navigates or changes when clicked. Give feedback only to that target. Preserve the installed component's own states before applying these defaults to app-owned compositions. Resolve token names from the project in both Light and Dark.

| Element | Default hover feedback |
| --- | --- |
| Informational card | Keep the card unchanged and use the normal cursor. |
| Card with only individual actions | Highlight only the button, link or other action under the pointer. |
| Fully clickable card | Prefer `Text/brand/primary` on the title. Use Elevation 1 instead when a lift better signals the whole target. Keep the surface distinct from its parent. |
| Clickable image card | Prefer a title color change. If the image is the focus, a subtle zoom clipped inside the existing frame is an alternative. |
| Clickable list item with padding | Use `Bg/surface/secondary` when it remains distinct from the parent and leaves space around the content. |
| List item without horizontal padding | Change the actionable text color. Keep metadata and independent controls unchanged. |
| Text link | Use the installed link hover color for its role and preserve existing link cues. |
| Table row | Follow the installed Table row behavior. Preserve selection and independent cell actions. |
| Existing Zerone component | Use its shipped interaction states. Avoid generic parent rules that restyle its internals. |

Choose one subtle cue. Avoid stacking a fill, shadow, border and scale change. Keep dimensions, text alignment and neighboring items stable across states.

- **Tight rows.** If a full-row highlight is necessary, allow `0.5rem` to `0.75rem` (8–12px) of breathing room on each side with a `0.5rem` radius. Use existing spacing and radius tokens. Where the parent has room, balance inline padding with equal negative margins on the target in every state, or use a non-interactive background layer behind the content. Keep the highlight inside the parent and clear of adjacent targets. Fall back to text feedback if space is tight.
- **Independent actions.** For a course card with a bookmark, use separate focusable controls. Scope the title change to the course action so hovering the bookmark affects only the bookmark. Avoid nesting buttons inside links or using a broad card hover selector that also fires over secondary actions.
- **Input methods.** Limit custom hover effects to hover-capable pointers with `@media (hover: hover) and (pointer: fine)`. Keep a visible `:focus-visible` indicator outside that query. Provide touch feedback on press and keep essential actions discoverable without hover. Disable optional zoom for reduced motion.

Verify the result with the [hover checklist](implementation-audit.md#hover-checklist).

## Make the screen work with real content

- **Content.** Use the product's vocabulary and available data. For prototypes, use realistic sample names, dates, units and varied lengths. Keep totals and trends consistent. Exercise long labels, empty results, loading and errors. Keep invented data out of production results.
- **Data visualization.** Choose a chart for the question being asked, such as bars for category comparisons. Use the same color for a series across views. Show units, time range and a readable scale. Include a meaningful summary or labels so essential information is available without hover or color perception. Check tooltip placement and narrow layouts.
- **Motion.** Preserve component transitions. For custom interactions, use brief, consistent feedback that explains a change in state or position. Avoid decorative entrance sequences that delay use. Respect reduced motion and keep state changes understandable without animation.
- **Consistency across pages.** Reuse header alignment, toolbar placement, filter order, spacing and feedback patterns for related tasks. Check a neighboring screen before introducing another pattern. Verify the result with the [visual checklist](implementation-audit.md#visual-checklist).

## Example decisions

**Learning dashboard.** For a returning learner, lead with the current course, progress and “Resume lesson”. Put upcoming deadlines in a compact list. Show course completion trends only if they inform the learner's next decision. On mobile, keep the current lesson ahead of supporting metrics.

**Settings form.** Group related fields under short headings on a shared surface. Place help and validation beside the relevant field. Use one “Save changes” action for settings saved together. Keep “Cancel” secondary and separate account deletion from routine edits.
