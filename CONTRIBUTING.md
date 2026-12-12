# Contributing

Use Node.js 24 and run `npm ci`, `npm run check`, and `npm test` before opening a pull request. Include the affected edition, reproduction steps, and any change to the component API or token references.

Keep React source in sync across both editions. Keep component-level token declarations and references in 2.0. For Lite, use Global and Alias tokens. Keep related CSS, token references, and third-party license notices together when changing an asset or component.

For UI changes check both themes and the relevant keyboard, focus, disabled, and nested component behavior.

After updating component exports, run `npm run generate:skill` to refresh the Agent Skill's component catalog. Keep the [token references](skills/zerone/references/) in sync with changes to the edition CSS.
