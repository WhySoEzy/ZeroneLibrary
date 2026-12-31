# Component usage

Use [component selection](component-selection.md) to choose a pattern before inspecting the local API. See [composition examples](composition-examples.md) for controlled fields and theme switching.

## Inspect the local API

Open the `.tsx` file and its stylesheet. Read exported prop types, defaults, native attributes, callbacks, and controlled or uncontrolled state. Trace sibling imports recursively if copying individual files. For example, a component may import `Label`, a calendar model, or an embedded icon helper. A single component download from the site's Code section includes its dependent files for that edition.

Use the app's existing import path. This example works when the source was copied to `src/zerone` and the app entry point is in `src`.

```tsx
import './zerone/zerone-tokens.css';
import { Button } from './zerone/Button';

export function SaveAction() {
  return <Button variant="outline" type="submit">Save changes</Button>;
}
```

Use `href` for navigation when the local Button supports it. Provide an accessible name for icon-only controls. Use the supported icon slot types, checking whether the component expects a React node or another value.

## Add a missing component

In a project with a selective Zerone install, run `npx --no-install zerone status` from the app folder to identify the installed edition and tracked files. Check the app's imports and source for components that may have been copied manually.

Use `npx --no-install zerone list --edition <edition>` to find a suitable component. If it is missing and adding it is within the task scope, run `npx --no-install zerone add <component> --edition <edition>` with the installed edition. For example, to add Modal to a Lite project, run `npx --no-install zerone add modal --edition 2.0-lite`. Then inspect the installed props and CSS before using it.

## Preserve behavior when composing

Use the component's public props and the application's normal layout wrappers. Preserve public event handlers, native focus behavior, disabled states, and existing controlled values. Check callback ownership for dismissible UI. If a surface renders inline, preserve the app's overlay and focus management when composing a modal experience.

For a rendering issue, verify the correct edition stylesheet is loaded, check the component CSS import, and confirm any required public asset paths. For an interaction issue, reproduce the behavior through the component's normal entry point in the app. Run the app's available checks and verify the affected state and related keyboard behavior.

Keep shipped TSX and CSS intact during app work. Use variants, slots, and documented tokens before adding wrapper styles. Avoid selectors targeting internal markup, forced control sizes, and overrides of built-in padding or interaction states. Follow [Layout](layout.md#fit-components-in-flex-and-grid) for outer sizing. Only redesign or extend library components when explicitly requested.

## Fields on grey surfaces

Compare the control's fill with its immediate background. Keep the default variant when the field is already distinct. If it blends into grey, follow these steps.

1. Check the installed props. Both editions support `inverse` on `TextInput`, `Dropdown`, `SearchBar`, `TextArea`, `ComboField`, `DateField`, `DatePicker`, `InputStepper`, and `PIN`. It defaults to `false`. Pass it to the outer component. `DatePicker` forwards it to `DateField` for both single dates and ranges. Keep `inputBackground` enabled on `InputStepper` when a visible fill is needed. Apply the same rule to similar controls.
2. For custom elements or controls without Inverse in the installed version, adjust only the affected instance's colors in the app. On `--bg-surface-secondary`, start with `--bg-surface-primary` for the field fill. Prefer a scoped token override where supported. Keep shared tokens and library files unchanged.
3. Keep the built-in focus ring at `0.125rem` (2px) and validation borders at `0.0625rem` (1px). Focus takes priority until blur. For `SearchBar`, use `status="error"` or `status="success"` for validation when supported.
4. Check Light and Dark modes. Keep labels, values, placeholders, and icons legible, and preserve distinct hover, keyboard focus, validation, and disabled states.

## Global CSS isolation

Scope custom state styles to app-owned elements, for example `.site-link:focus-visible`. Review broad selectors such as `*:focus`, `.website :focus-visible`, `input:focus` and `button:hover` for unintended matches inside Zerone controls. A field wrapper may already draw the focus ring with `:focus-within`. Avoid adding a second outline, border or shadow to the native field. Narrow the conflicting selector and preserve visible keyboard focus. Never suppress focus indicators globally.

## Button

Use Button for an action and its `href` form for navigation. It consists of an optional leading icon, a label, and an optional trailing icon. The TSX file declares `variant` (solid, tonal, outline, ghost), `tone` (brand, neutral, negative, positive, social), `size` (small, medium, large), `inverse`, and icon props. It also inherits the applicable native attributes. It imports Button.css, and the application supplies the edition tokens. Let the component handle hover, pressed, focus, and disabled styling. Use solid for the primary action and lower emphasis variants for secondary actions.

```tsx
<Button type="submit" tone="brand" variant="solid">Save changes</Button>
<Button href="/settings" tone="neutral" variant="ghost">Settings</Button>
```

Give an icon-only button an accessible name. Use the Button's native disabled support for an unavailable action.

## Form, navigation, and feedback patterns

- **Branding**. When a prototype has no logo, use `BrandLogo` in a header, sign-in screen, or sidebar. Import it independently for custom layouts. Sidebar uses it by default if its `logo` prop is omitted. Use the app's logo when it has one.
- **Forms**. Use TextInput for single-line entry and Dropdown for a constrained list of options. Keep a visible label, follow the local value and change API, and associate any error message with its field. Avoid a placeholder-only label or an independently styled replacement for a supported state.
- **Navigation**. Use Tab or SegmentedControls when switching comparable views and Breadcrumb for a hierarchy. Keep the selected item and panel state in sync. Use links for destination changes.
- **Sidebar footer**. Prefer the built-in `showFooter` with `theme` and `onThemeChange`. Let the header, menu and footer own their insets. In an expanded sidebar, including overlays, fill the footer's inner width with equally sized Light and Dark segments and visible labels. At the default 240px width, the footer has 20px padding per side and the switcher spans 200px. In a collapsed sidebar, center the compact switcher at its intrinsic size. Keep the footer free of horizontal padding and avoid full-width or flex overrides on the compact control and its buttons. Leave standalone switchers unchanged.
- **Labeled controls**. Prefer icons with labels on desktop when space permits. Use compact variants only when the surface is collapsed or space runs out. Keep accessible names in icon-only variants.
- **Feedback**. Use inline Alert for persistent context, Toast for transient feedback, and Loading or SkeletonLoading while waiting. Choose the feedback pattern by duration and whether the user needs to act.

<!-- zerone-recipes:start -->
## Component recipes

Both editions share these starting points. Import named exports from the installed path. Replace sample content and wire actions to the app. Group exports live in the item module except ButtonGroup, which has its own module.

### Accordion

Use multiple for independent expansion. In a card with --space-inset-20 horizontal padding, use <AccordionGroup expandHitArea> to extend clicks into the empty side gutters. Keep the padding on the card only. Header text, icons, dividers and content stay aligned. Omit expandHitArea when there is no free space on either side, including nested lists.

For related siblings use AccordionGroup with direct children. The group owns the default gap (--space-gap-16).

```tsx
<AccordionGroup expandHitArea><Accordion title="Delivery">Two days</Accordion><Accordion title="Returns">30 days</Accordion></AccordionGroup>
```

### ActionButton

Name icon-only actions and preserve their hit target.

```tsx
<ActionButton>Edit</ActionButton>
```

### Alert

Use tone for meaning and include a readable message.

```tsx
<Alert title="Saved">Your changes are ready.</Alert>
```

### AppBarHeader

Use leading and trailing slots for actions.

```tsx
<AppBarHeader title="Orders" />
```

### AppNavbar

Supply items with icons and labels. Sync the selected value with navigation.

```tsx
<AppNavbar items={[{value:"home",label:"Home",icon:<LucideIcon name="Home" />}]} />
```

### Avatar

Provide meaningful alt text or empty alt beside an identical name.

```tsx
<Avatar initials="AN" alt="An Nguyen" />
```

### Badge

Use counts or notification dots. Use Tag for status text.

```tsx
<Badge count={3} />
```

### BottomSheet

Use one backdrop and focus owner. Test dismissal on touch.

```tsx
<BottomSheet title="Filters">Filters</BottomSheet>
```

### BrandLogo

Keep the intrinsic aspect ratio.

```tsx
<BrandLogo />
```

### Breadcrumb

Supply ordered navigation items and mark the current destination.

```tsx
<Breadcrumb items={[{label:"Orders"},{label:"Details"}]} />
```

### Button

Give icon-only buttons an accessible name. Keep standard foreground tokens.

For related siblings use ButtonGroup with direct children. The group owns the default gap (--space-gap-12).

```tsx
<Button size="medium" variant="solid">Continue</Button>
```

### ButtonGroup

Pass buttons directly. Use joined only for a connected set.

```tsx
<ButtonGroup><Button>Cancel</Button><Button>Save</Button></ButtonGroup>
```

### Calendar

Keep month and date values consistent. Use DatePicker for a popup.

```tsx
<Calendar />
```

### CalendarCell

Use Calendar for a complete date grid.

```tsx
<CalendarCell>14</CalendarCell>
```

### Chart

Set the scale and unit. Use raw for counts and percent for ratios.

```tsx
<Chart variant="bar" responsive height={220} valueFormat="raw" data={[{label:"Mon",value:60}]} />
```

### CloseButton

Provide a target-specific accessible name and dismissal handler.

```tsx
<CloseButton aria-label="Close filters" />
```

### ComboField

Use prefixOptions for selectable prefixes. Verify the popup inside dialogs.

```tsx
<ComboField label="Amount" prefix="USD" />
```

### DateField

Connect onCalendarClick or use DatePicker for an integrated calendar.

```tsx
<DateField label="Due date" onCalendarClick={() => {}} />
```

### DatePicker

Use the integrated calendar. Keep popup hosts inside active dialogs.

```tsx
<DatePicker label="Due date" />
```

### Divider

Let a single layer own separation and surrounding space.

```tsx
<Divider />
```

### Drawer

Use for supplementary panels. Keep workspace navigation in Sidebar.

```tsx
<Drawer title="Filters">Filters</Drawer>
```

### Dropdown

Use inverse on muted surfaces. Check scrolling and placement near viewport edges.

```tsx
<Dropdown label="Team" options={[{value:"a",label:"First"},{value:"b",label:"Second"}]} />
```

### Dropzone

Provide a keyboard alternative to file dragging. Verify accept and size feedback.

```tsx
<Dropzone />
```

### ExportButton

Connect the export action to real file generation.

```tsx
<ExportButton>Export</ExportButton>
```

### FileAttachment

Connect removal and show the actual file name.

```tsx
<FileAttachment fileName="Report.pdf" />
```

### Icon

Use a built-in alias. Label the enclosing interactive control.

```tsx
<Icon name="dateCalendar" />
```

### Indicator

Keep count and selection synchronized with the slides.

```tsx
<Indicator count={3} />
```

### InlineContent

Use the icon slot and check wrapping with long text.

```tsx
<InlineContent>Details</InlineContent>
```

### InputStepper

Set bounds and step. Verify keyboard and button changes.

```tsx
<InputStepper min={0} max={10} />
```

### Label

Connect htmlFor to the input id. Avoid duplicating built-in labels.

```tsx
<Label htmlFor="reference">Reference</Label>
```

### LanguageSwitcher

Connect locale changes to translated content.

```tsx
<LanguageSwitcher />
```

### Loading

Name the operation and avoid repeated announcements.

```tsx
<Loading label="Loading orders" />
```

### LucideIcon

Use a supported icon name. Label the parent action.

```tsx
<LucideIcon name="Calendar" />
```

### Modal

Use the footer slot for actions. Keep a single dialog and backdrop owner.

```tsx
<Modal title="Confirm" footer={<Button>Save</Button>}>Save changes?</Modal>
```

### PageControls

Synchronize count and index with the visible page.

```tsx
<PageControls count={4} />
```

### Pagination

Reset the page when filters change.

```tsx
<Pagination pageCount={6} />
```

### PIN

Use one PIN component per code. Exercise paste and deletion.

```tsx
<PIN length={6} />
```

### ProgressBar

Check the parent width and pass a matching value and maximum.

```tsx
<ProgressBar label="Weekly goal" value={22} max={25} />
```

### ProgressStep

Provide ordered steps. Check narrow screens and long labels.

```tsx
<ProgressStep items={[{label:"Start"},{label:"Finish"}]} />
```

### ProgressUpload

Bind progress to upload state and connect cancellation.

```tsx
<ProgressUpload label="Report.pdf" value={40} />
```

### SearchBar

Connect filtering and reset stale results on clear.

```tsx
<SearchBar aria-label="Find orders" />
```

### SegmentedControls

Use items for mutually exclusive views. Keep values unique.

```tsx
<SegmentedControls items={[{value:"a",label:"First"},{value:"b",label:"Second"}]} />
```

### SelectionControls

Use one fieldset per question. Give radios distinct values and one name.

For related siblings use SelectionGroup with direct children. The group owns the default gap (--space-gap-12).

```tsx
<SelectionGroup legend="Delivery" name="delivery"><SelectionControls value="a" label="Standard" /><SelectionControls value="b" label="Express" /></SelectionGroup>
```

### Sidebar

Use groups directly at every breakpoint. Check the rail and footer widths.

```tsx
<Sidebar groups={[{items:[{label:"Home",value:"home"}]}]} />
```

### SkeletonLoading

Match the final layout and remove on completion.

```tsx
<SkeletonLoading lines={3} />
```

### Slider

Provide accessible labels and bounds. Test arrow keys.

```tsx
<Slider min={0} max={100} />
```

### SmallHeader

Use the action slot for a secondary action.

```tsx
<SmallHeader label="Recent orders" />
```

### StarRating

Use readOnly for display. Expose a meaningful rating label.

```tsx
<StarRating value={4} readOnly />
```

### Tab

Use one items array. Synchronize the active panel with its value.

```tsx
<Tab items={[{value:"a",label:"First"},{value:"b",label:"Second"}]} />
```

### Table

Use columns and rows. Confine scrolling to the table on narrow screens.

```tsx
<Table columns={[{key:"name",title:"Name"}]} rows={[]} />
```

### TableCell

Prefer the table column renderer. Keep status styles consistent.

```tsx
<TableCell text="Order" />
```

### Tag

Use the same shape for statuses in a set.

```tsx
<Tag>Pending</Tag>
```

### TextArea

Use built-in labeling and helper slots. Check focus and error states.

```tsx
<TextArea label="Notes" />
```

### TextInput

Use built-in control styling. Check for a second focus ring. Supply a label, aria-label or aria-labelledby.

```tsx
<TextInput label="Name" />
```

### ThemeSwitcher

Bind to the actual theme and use compact mode on a collapsed rail.

```tsx
<ThemeSwitcher />
```

### Toast

Announce feedback once and provide enough time to read it.

```tsx
<Toast message="Saved" />
```

### Tooltip

Use a focusable trigger. Check both keyboard and pointer access.

```tsx
<Tooltip content="More information" trigger={<button>Help</button>} />
```

### TreeSelect

Use nested items and stable unique values.

```tsx
<TreeSelect items={[{value:"a",label:"First"},{value:"b",label:"Second"}]} />
```

### Upload

Connect file handling and validation. Use Dropzone for a drop surface.

```tsx
<Upload />
```

### User

Use built-in avatar and description slots.

```tsx
<User name="An Nguyen" />
```
<!-- zerone-recipes:end -->
