# Color and theming

## Resolve project token names

1. Read every `tokenRenames` batch in `.zerone/install.json` in saved order. Follow individual tokens and group prefixes across Global and Alias in both editions and Component in 2.0. Within each batch, match an exact CSS name or a prefix followed by a hyphen, preserve the suffix and apply the matching pair once. Later batches can rename a group again or reverse a change.
2. Verify the resulting names in the imported `zerone-tokens.css`, component styles and active theme overrides. Use the installed CLI's [token lookup commands](cli.md#choose-the-operation) when available. If there is no rename history or the records disagree with the CSS, trace the live declarations and bindings directly. Do not replay renames on the project or edit bundled skill examples.
3. Resolve each layer independently. If `color/primary` became `color/academy` and `brand/primary` became `brand/main`, use `var(--brand-main)` for the primary brand role. Check which Academy shade it references in each theme. A palette rename alone leaves the Alias name unchanged.

## Choose an existing role

Start with a component prop or preset. Use the installed Component token for a specific part in 2.0, or its Alias in Lite. For app styling, look up the semantic role in [Alias](alias-tokens.md) and follow its binding to [Global](global-tokens.md). Choose by meaning and state. A matching hex value in one theme alone is insufficient.

- Reference the resolved token directly. Avoid parallel names such as `--paper: var(--bg-surface-primary)`, `--gap: var(--space-gap-20)` and page palettes such as `--ink` or `--mint`.
- Preserve the token set and bindings in the reference design. If no existing role fits, describe the gap and get explicit approval before adding a role or changing a binding. Keep runtime values such as chart positions local to the app.
- When reusing a snippet, check the matching part in the installed edition first. For example, the 2.0 Modal uses `--component-modal-radiuscorner`. Lite's Modal uses `--radius-component-modal`. Use each component's built-in radius. Adding a fallback for a missing Component token conceals an edition mismatch.

## Default color roles

| Role | Application |
| --- | --- |
| Surface | Use `--bg-surface-primary` for the main surface and `--bg-surface-secondary` for a nested region that needs separation. |
| Text | Use `--text-base-primary` for main content and the applicable secondary text alias for supporting content. |
| Icon and border | Match the icon or border alias to its function and the underlying surface. Verify focus outlines on that surface. |
| Brand | Use the brand role for the primary action and its interactive states. Use the installed component variants when available. |
| Support | Use status aliases for errors, warnings, and success. Pair them with a meaningful label, message, or icon. |

By default in both editions, `Brand/primary` resolves to `Color/primary/700` (`#5D72DB`) in Light mode and `Color/primary/600` (`#6880F6`) in Dark mode.

## Apply project branding

1. Locate the active `zerone-tokens.css` via the project's [managed paths](cli.md#managed-paths). Resolve renamed tokens first. Change project-wide brand and font values at their existing Global declarations in that file. Keep one definition. Never edit the skill assets or duplicate the ramp in `style.css`, `:root[data-theme]` or page rules. Check existing overrides for conflicts and preserve intentional user changes.
2. For a managed installation with `theme set`, use the local CLI. Substitute the requested values and omit any unchanged option. For example:

   ```sh
   npx --no-install zerone theme set --color "#006B5F" --font "Be Vietnam Pro" --dry-run
   ```

   Review the proposed file and values, then remove `--dry-run` to apply the requested change. The CLI backs up the file and respects saved renames. Resolve duplicate declarations or missing groups before retrying. If the CLI lacks the command or the installation is manual, back up the file and use an approved complete palette in place. If only a seed is available, obtain a compatible generator or agree on the missing palette before proceeding. Do not silently upgrade.
3. For a color change, verify all 11 shades (50, 100 through 900, 950) and 5 alpha steps (10 through 50) against the requested seed and the CLI output. Check the complete ramp even if some values were unchanged. The seed belongs at 700. By default Light uses that exact value and Dark uses the generated 600. Honor deliberate custom bindings. Check the computed brand role and a rendered action in both themes, including hover, focus, disabled, inverse and subtle surfaces. Check contrast before accepting the result. If the user explicitly requires the identical color in both modes, review the relevant Alias bindings and contrast separately.
4. For additional brand colors or contrast changes, follow [palette and theme bindings](#palette-and-theme-bindings). For a font change, [load and verify the family](#customize-fonts). Check [renamed references](#verify-token-references) after the build.

Normal `update` and `upgrade` merge compatible token additions and default changes while preserving local values. Review conflicts in the report. A `switch` keeps compatible local token values and stops on incompatible edits. Preview edition switches, inspect the changed tokens and keep a backup. An explicit `--overwrite` can replace customizations. Never use it to bypass review.

## Palette and theme bindings

1. **Global.** For a second or third independent brand color, add only the required sibling groups `Color/secondary`, `Color/tertiary` directly after the primary ramp in the same token file. Respect renamed groups and check for collisions. Use the [complete shade and alpha pattern](#apply-project-branding) for each. Keep raw brand values here. A hover shade of the same color needs no new palette.
2. **CLI scope.** Check local help. Preview an extra palette with `npx --no-install zerone theme set --palette secondary --color "#245580" --dry-run` or select `tertiary`. Omitting `--palette` targets primary. On older versions without this option, back up the token file and insert the approved ramp there. Use `token group add` to restore pruned groups. Recheck custom bindings after updates and edition switches.
3. **Alias.** Keep `--brand-secondary` and `--brand-tertiary` bound to the primary interaction states. Map additional project palettes only to roles approved in the design. App styles consume the semantic name. Never redefine brand or Alias colors in app styles, inline theme objects or component selectors.
4. **Light and Dark.** Setting a primary color changes the Global palette and preserves Alias and Component bindings. Report contrast issues for design review before changing those bindings. Check [token contrast](cli.md#ui-diagnostics) and test each foreground on its actual background with the [contrast checks](accessibility.md). Check `:root`, explicit Dark and OS Dark, then switch back to Light.

## Rename the Global brand palette

Rename only on explicit request. Confirm the target name if missing. Use the installed group as the source, independently of any brand or directory change.

For a CLI-managed app, preview the affected files from the app folder using its installed CLI. This example renames `Color/primary` to `Color/bluesea`.

```sh
npx --no-install zerone token rename color/primary to color/bluesea --dry-run
```

After reviewing the preview, run the same command without `--dry-run` and confirm the CLI prompt. Keep `.zerone/install.json` with the project so future Zerone updates apply the same rename. With manually copied source, update the declarations and references in place using the approved group prefix.

Keep every shade and alpha suffix. For example, `--color-primary-700` becomes `--color-bluesea-700`, and `--color-primary-alpha-20` becomes `--color-bluesea-alpha-20`. Preserve the project's current Alias names and update their bindings to the renamed palette.

## Verify token references

After building, [resolve the final token names](#resolve-project-token-names) across **all** renamed groups and individual tokens. Check Global and Alias in both editions, plus Component in 2.0. Compare final names against live declarations and scan app CSS, TSX, theme overrides, relevant examples and dynamic lookups for stale names. Respect reversed or chained renames. Exclude historical records, backups and the bundled skill. Check unresolved bindings and fallbacks in the [implementation audit](implementation-audit.md). Fix affected app uses within scope, then rebuild and rerun `doctor --ui` where supported.

## Customize fonts

The shipped CSS in both editions starts with `--font-family` before the Global primary palette. Locate it by its resolved name in existing projects. Use the [project branding procedure](#apply-project-branding) with `--font`. The command does not download fonts. Load the requested files and weights in the app. Preserve the Display, Heading and Body bindings unless a role needs an explicitly different family. Check actual font requests, rendered glyphs and the [typography presets](typography.md#customize-the-font-family) for clipping or fallback in both Web and App layouts.
