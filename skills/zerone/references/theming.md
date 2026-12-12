# Color and theming

| Role | Application |
| --- | --- |
| Surface | Use `--bg-surface-primary` for the main surface and `--bg-surface-secondary` for a nested region that needs separation. |
| Text | Use `--text-base-primary` for main content and the applicable secondary text alias for supporting content. |
| Icon and border | Match the icon or border alias to its function and the underlying surface. Verify focus outlines on that surface. |
| Brand | Use the brand role for the primary action and its interactive states. Use the installed component variants when available. |
| Support | Use status aliases for errors, warnings, and success. Pair them with a meaningful label, message, or icon. |

To customize brand, start at the Global `Color/primary` palette, including its alpha ramp. Check the Light and Dark Alias mappings and retain the bindings across layers. Changing `--color-primary-600` alone can leave hover, alpha, or subtle brand surfaces using the old palette. Review derived colors and the actual combinations in the app. Use [Global](global-tokens.md) and [Alias](alias-tokens.md) to locate the relevant source declarations.

Use an inverse variant on the surface it is intended for. Test its default, hover, focus, and disabled combinations both with the default brand and after customization.

## Customize fonts

Set `--font-family` to change the shared family. Display, Heading, and Body follow it by default in both editions. Override `--font-type-display`, `--font-type-heading`, or `--font-type-body` when a role needs a different family.

Load the font files and required weights, then check the Web and App type scales and affected components for wrapping and clipping. See [Typography](typography.md#customize-the-font-family) for CSS examples.
