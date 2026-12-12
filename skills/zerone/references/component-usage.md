# Component usage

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
- **Feedback**. Use inline Alert for persistent context, Toast for transient feedback, and Loading or SkeletonLoading while waiting. Choose the feedback pattern by duration and whether the user needs to act.
