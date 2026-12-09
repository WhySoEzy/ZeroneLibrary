# Setup and theming

## Set up an edition

Start with a React and TypeScript app that supports CSS imports. If the user already has an edition in their app, work from those files. If starting fresh, use the selected edition from [Zerone Source](https://github.com/WhySoEzy/ZeroneLibrary) or its Develop download.

| Edition directory | Token layers |
| --- | --- |
| `editions/2.0/` | Global, Alias, Component |
| `editions/2.0-lite/` | Global, Alias |

Copy the `.tsx` and `.css` files into the app's existing Zerone directory, or use `src/zerone/` for a fresh setup. Keep each component next to its stylesheet and preserve sibling files it imports. If any included source references `/assets/zerone/`, merge the bundled `public/assets/zerone/` into the application's public directory. Import the edition's `zerone-tokens.css` once at the app entry point. Keep one edition per app because the two editions share selectors and token names.

In the website's downloadable bundle, look in `assets/2.0/` and `assets/2.0-lite/` for reference CSS. In the GitHub repository, look in the edition directories. For a project already using Zerone, use its installed files as the authority. Obtain the React modules and component assets from the edition source download.

## Use theme tokens

Use semantic Alias tokens for application surfaces and component states, and follow the component's own CSS for targeted customization. In Full 2.0, a component stylesheet may reference Component tokens. In Lite, use the Global and Alias layers it ships.

Read the actual CSS declarations before using a token. For example, current source may use `--bg-surface-primary` while an earlier download uses `--bg-base-primary`. Use the name declared in that download unless the task includes migrating the library. Check both themes when changing the role or value of a token.

Set `data-theme="light"` or `data-theme="dark"` on `<html>` to force a mode. Removing the attribute follows the OS preference. If the app already persists a choice, apply it using the app's existing theme initialization.

When the same edition includes `zerone-typography.css`, import it after the token stylesheet and read the class names from that file. Load Inter only if the project uses it and has the font available. Older source downloads can use the declared font tokens directly.
