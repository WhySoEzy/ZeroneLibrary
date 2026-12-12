# Icon system

Use `LucideIcon` from the installed Zerone edition. Its TSX files include the renderer and SVG data, so the bundled icons work without installing `lucide-react`. Verify the exact icon name in `LucideIconData.tsx`.

If a selective install lacks `LucideIcon.tsx` and the task needs a standalone icon, run `npx --no-install zerone add lucide-icon --edition <edition>` with the project's installed edition (`2.0` or `2.0-lite`). For example, when the default install path is `src/zerone/` and the calling file is in `src/`:

```tsx
import { LucideIcon } from './zerone/LucideIcon';

<LucideIcon name="Download" size={24} />
```

An existing app can reuse its own Lucide icons in compatible slots. Keep the stroke width consistent with Zerone.

- Use the existing component's icon slot and scale. Common UI sizes are 16, 20, and 24px. Zerone Lucide outline icons use a stroke width of 1.5 on the standard 24px SVG viewBox. Preserve the geometry of branded artwork.
- Use semantic colors and let decorative glyphs inherit their container's text or icon color. Keep branded marks in the library's dedicated slots.
- Use a label such as `aria-label="Download report"` on the interactive control. Decorative icons should stay out of the accessibility tree.
- Preserve `LUCIDE-LICENSE` when redistributing the included icon artwork.
