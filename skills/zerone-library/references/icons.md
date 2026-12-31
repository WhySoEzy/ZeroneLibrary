# Icon system

Use a named import from `lucide-react` and the installed `ZeroneIcon` style wrapper. The wrapper defaults to a 20px icon, stroke width 1.5, currentColor, and decorative accessibility attributes. Named imports let bundlers tree-shake unused icons.

If a selective installation lacks `LucideIconBase.tsx`, run `npx zerone add lucide-icon` using the installed edition. The CLI records or installs the compatible npm dependency.

```tsx
import { Download } from 'lucide-react';
import { ZeroneIcon } from './zerone/LucideIconBase';

<ZeroneIcon icon={Download} size={24} />
```

Icon slots also accept a named Lucide component with equivalent props directly. For legacy applications, `LucideIcon` from `LucideIcon.tsx` still accepts string names. It supports dynamic names through Lucide's full catalog, so prefer the static import above for new code and migrate fixed icon names when updating.

- Match the component's existing slot and scale (commonly 16, 20, 24px); use the 1.5 outline stroke on a 24px viewBox.
- Let the icon inherit semantic text/icon color and preserve branded artwork in dedicated slots.
- Label icon-only interactive controls. Keep decorative glyphs out of the accessibility tree.
- Preserve `LUCIDE-LICENSE` when redistributing Lucide artwork.
