# Contributing

Use Node.js 24 and run `npm ci`, `npm run check`, and `npm test` before opening a pull request. Include the affected edition, reproduction steps, and any change to the component API or token references.

Keep React source in sync across both editions. Keep component-level token declarations and references in 2.0. For Lite, use Global and Alias tokens. Keep related CSS, token references, and third-party license notices together when changing an asset or component.

For UI changes check both themes and the relevant keyboard, focus, disabled, and nested component behavior.

When a component contains a control already available in Zerone, compose the shared component and keep its interaction and variants in the shared implementation.

After each fix or update and before pushing, review both editions for obsolete files and embedded assets. Check component imports, public paths, dynamic references, and CLI dependencies before deleting files. Run the source checks after cleanup.

After updating component exports, run `npm run generate:skill` to refresh the Agent Skill's component catalog. Keep the [token references](skills/zerone-library/references/) in sync with changes to the edition CSS.

Edit `skills/zerone-library/` for the distributable skill and ZIP.

## Public launch check for Bun

- [ ] Once the repository is public, test `bun add -D "WhySoEzy/ZeroneLibrary#TAG"` in a clean project without GitHub credentials. Substitute the latest stable release tag. Verify the resolved commit in `bun.lock`, run `bun run zerone --help`, and check `status` and `upgrade` for both editions. Only then replace the private Git URL in Develop, the README and the agent skill, and update the command tests.
