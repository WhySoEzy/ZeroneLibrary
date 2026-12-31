# Zerone 2.0 Lite

Copy components, CSS, and imported siblings from `editions/2.0-lite/`. Keep Lite's stylesheet and component files together. Lite uses Global values and Alias roles, including color, typography, spacing, and effects. Its component CSS resolves those roles without the 2.0 Component tier.

| Need | What to use |
| --- | --- |
| Brand palette, primitive numbers, or font defaults | The matching edition in [Global tokens](global-tokens.md) |
| Surface, text, icon, border, status, sizing, or effect roles | The Lite tables in [Alias tokens](alias-tokens.md) |
| A built-in state or variant | The Lite module's exported API and its stylesheet |
| An app-specific customization | The installed Alias tokens and the app's theme layer |

If a copied example names a Component token, check the Lite component CSS to see which declared Alias role controls the same part. Verify both themes and affected nested controls after changes.
