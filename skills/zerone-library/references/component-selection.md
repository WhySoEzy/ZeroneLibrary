# Component selection

## Map the requested UI

1. Review the selected edition's entire [catalog](components.md). Cross-check the release with `npx --no-install zerone list --edition <edition>` or the edition source. The app's imports and `zerone status` show only what is present locally. A missing import does not establish a library gap.
2. Inventory the changed screens, including secondary actions, filters, navigation, overlays, feedback and responsive states. Internally map each need to a candidate, variant or composition and the behavior the app must own. No mapping approval is needed.
3. Prefer the most specific component that satisfies the actual interaction. Check variants, slots, supported tokens and composition before introducing a replacement. Follow [component usage](component-usage.md#add-a-missing-component) to add only the needed modules and verify local APIs. If discovery is incomplete, state the limitation before assuming a gap.
4. Keep a custom implementation limited to the unsupported part. Preserve the user's design, existing project conventions and accessibility. Reuse Zerone controls, icons, typography and tokens within it.

## Common decisions

| Requirement | Start with | Check |
| --- | --- | --- |
| Search an employee list | `SearchBar` | The app filters records and resets pagination. |
| Pick an existing value | `Dropdown` | Enable `searchable` for filtering options. |
| Type a value with a fixed or selectable prefix | `ComboField` | Use `TextInput` for ordinary single-line text and `TextArea` for multiline text. |
| Enter a date or range | `DateField` | Use `DatePicker` for integrated calendar selection. |
| Navigate a workspace | `Sidebar` | Follow [responsive sidebar navigation](component-selection.md#responsive-sidebar-navigation). Consider `AppBarHeader` and `AppNavbar` for app layouts. |
| Show account identity | `User` | Use `Avatar` alone for an image or initials. |
| Export records | `ExportButton` | Check file icon support. The app generates and downloads the file. |
| Perform a general action | `Button` | Use icon slots and an accessible name for icon-only actions. |
| Show record status or unread count | `Tag` or `Badge` | Use a status label with a tone, or a dot or count for notifications. |
| Browse records | `Table` and `Pagination` | Keep filtering, sorting across pages and page state consistent. |
| Group related expandable answers | `AccordionGroup` from `Accordion` | Use direct `Accordion` children. Enable `multiple` only when needed. |
| Visualize a series | `Chart` | Check line, area, grouped bars, donut, pie, radial and built-in tooltip support first. |
| Confirm or edit | `Modal`, `Drawer` or `BottomSheet` | Verify which layer owns dismissal, focus, scrolling and backdrop. |
| Explain an action or divide groups | `Tooltip` or `Divider` | Preserve accessible names and semantic grouping. |

See [usage patterns](component-usage.md#form-navigation-and-feedback-patterns) for theme switching, navigation, branding and feedback.

## Mobile website menu

When a website navbar collapses on mobile, open its links in a panel that slides in from the right. Set `width: 100%` and `max-width: 20rem` (320px at the default root size). Use one black backdrop at 50% opacity in both themes with `--color-black-alpha-50`. Apply the token to the backdrop alone so the panel stays opaque. This exception applies only to website navigation. Keep the [workspace Sidebar](component-selection.md#responsive-sidebar-navigation) behavior separate.

## Responsive sidebar navigation

Prefer the same `Sidebar` across breakpoints. Keep it persistent on desktop and present it directly as an overlay on tablet and mobile. Preserve menu items, active state, spacing and footer. Add a `Drawer` only when the interaction specifically requires a separate drawer surface.

For overlay navigation, let the app manage visibility, scrolling, dismissal, focus and a single backdrop using the skill's overlay tokens. Use `CloseButton` to dismiss the menu. If the built-in header only supports collapsing, use `showHeader={false}` and render the brand and close action once in an app header above the sidebar.

## Composition examples

- **HR dashboard**. Combine a period Dropdown with Chart groups using `variant="bar"` and `barType="multiple"`. Compose the shared axis in the app. For a KPI sparkline, verify line support in the selected release before drawing a custom series.
- **CRM**. Compose SearchBar, Dropdown, Table and Pagination. Open the selected record in a Drawer with User and editable fields. Keep customer data and permissions in the app.
- **Commerce**. Combine a product image and price with InputStepper and Button. Keep inventory limits and cart updates in the app. Check the installed stepper's bounds and callbacks.
