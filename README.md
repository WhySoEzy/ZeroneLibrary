# Zerone Library

Zerone is a copy-and-paste React design system with TypeScript components, plain CSS, and light and dark design tokens. The [Zerone documentation website](https://github.com/WhySoEzy/ZeroneDS) has its own repository.

| Edition | Tokens | Source | Figma |
| --- | --- | --- | --- |
| 2.0 | Global, Alias, and Component | [React, CSS, and tokens](editions/2.0) · [Token reference](editions/2.0/zerone-library.md) | [Zerone 2.0](https://www.figma.com/community/file/1420604836785710311/zerone-library-2-0) |
| 2.0 Lite | Global and Alias | [React, CSS, and tokens](editions/2.0-lite) · [Token reference](editions/2.0-lite/zerone-library.md) | [Zerone 2.0 Lite](https://www.figma.com/community/file/1501123476616291541/zerone-library-2-0-lite) |

Both editions use the same React source and have their own stylesheets. Choose one edition per app because the token names and CSS selectors are shared.

## Quick start

1. Get an edition from [GitHub Releases](https://github.com/WhySoEzy/ZeroneLibrary/releases) or clone this repository.
2. Copy its root `.tsx` and `.css` files into `src/zerone` in your React + TypeScript app. Merge its `public/assets` into your app's public directory so those files are served at `/assets/`.
3. Import the selected `zerone-tokens.css` once in your app entry point. All component styles rely on this shared stylesheet. Load Inter in your application or use the system font fallback.

```tsx
import './zerone/zerone-tokens.css';
import { Button } from './zerone/Button';

export default function App() {
  return <Button variant="outline">Continue</Button>;
}
```

Set `data-theme="light"` or `data-theme="dark"` on the root `<html>` element. Omit the attribute to follow the system color preference. Components import their own CSS and can import sibling modules. React and React DOM 19 are used by this repository's verification.

## Text styles

Import `zerone-typography.css` from the same edition as your tokens to apply a Figma Text style with one CSS class.

```tsx
import './zerone/zerone-tokens.css';
import './zerone/zerone-typography.css';

export function PageHeading() {
  return (
    <header>
      <h1 className="text-web-h1-bold">Account settings</h1>
      <p className="text-web-body-md-extend-regular">Manage your profile and preferences.</p>
    </header>
  );
}
```

Use `text-web-` for the Web scale, `text-app-` for the App scale, and `text-component-` for component text styles. Class names follow the Figma style path in lowercase with hyphens. For example, `App/Body-lg/Italic/Medium` maps to `text-app-body-lg-italic-medium`, and `Component/Web/Button/Small` maps to `text-component-web-button-small`. Load Inter’s italic face if you use italic presets.

## For AI agents

The [Zerone Agent Skill](skills/zerone/SKILL.md) guides coding agents through finding an app's edition, reading component APIs, and using the tokens the app already ships. Add the `skills/zerone` folder to a skill directory supported by your agent. For Codex, use `.agents/skills/zerone/` in your application repository. Keep `references/` with `SKILL.md`.

After updating edition catalogs or component exports, run `npm run generate:skill` to refresh the token tables and component catalog. The skill's guidance files are maintained separately from the generated references.

## Development

Use Node.js 24. Run `npm ci`, `npm run check`, and `npm test` to type-check and bundle both editions and smoke-test their React rendering. See [contributing](CONTRIBUTING.md) for the edition and asset conventions.

## License

Zerone's original code and documentation are available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for redistributed material.
