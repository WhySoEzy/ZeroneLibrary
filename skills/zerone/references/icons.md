# Icon system

- Prefer the application's existing Lucide integration or the edition's `LucideIcon.tsx` renderer and its sibling data modules. Verify the exact icon name in the local catalog. For example, the local renderer uses `ChevronDown` and `Download`.
- Use the existing component's icon slot and scale. Common UI sizes are 16, 20, and 24px. Preserve canonical artwork geometry and stroke weight. Standard Lucide outlines use a 2px stroke on a 24px viewBox.
- Use semantic colors and let decorative glyphs inherit their container's text or icon color. Keep branded marks in the library's dedicated slots.
- Use a label such as `aria-label="Download report"` on the interactive control. Decorative icons should stay out of the accessibility tree.
- Preserve `LUCIDE-LICENSE` when redistributing the included icon artwork.
