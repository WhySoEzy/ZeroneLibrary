# Zerone library

Zerone is a free UI library for designers and developers. It pairs reusable Figma components with React components written in TypeScript and uses shared design tokens to keep light and dark themes consistent across design and code.

## Quick start

Use npm, pnpm, Yarn or Bun to install the full library or individual components.

Get started → [dev.zeronelibrary.space/develop](https://dev.zeronelibrary.space/develop/)

## Editions

| Edition | Tokens | Source | Figma |
| --- | --- | --- | --- |
| 2.0 | Global, Alias, and Component | [React, CSS, and tokens](editions/2.0) · [Global tokens](skills/zerone-library/references/global-tokens.md#20) | [Zerone 2.0](https://www.figma.com/community/file/1420604836785710311/zerone-library-2-0) |
| 2.0 Lite | Global and Alias | [React, CSS, and tokens](editions/2.0-lite) · [Global tokens](skills/zerone-library/references/global-tokens.md#20-lite) | [Zerone 2.0 Lite](https://www.figma.com/community/file/1501123476616291541/zerone-library-2-0-lite) |

Both editions use the same React source and have their own stylesheets. Components use named Lucide React imports; the CLI installs or records the required icon dependency. For custom icons, use named imports with ZeroneIcon from LucideIconBase.tsx (1.5 stroke width). Choose one edition per app because the token names and CSS selectors are shared.

## CLI Reference

Explore commands for installing components, managing tokens and updating your project → [dev.zeronelibrary.space/cli](https://dev.zeronelibrary.space/cli/)

Run `npx zerone status` to compare installed and latest releases. Interactive commands also notify you about updates. Checks cache release metadata for 24 hours and skip CI. Set `ZERONE_NO_UPDATE_NOTIFIER=1` to opt out. Use `npx zerone upgrade` to review changes at any time.

## AI agents

The Zerone skill helps your coding agent use Zerone’s components, design tokens and implementation guidelines.

Install and update the skill → [dev.zeronelibrary.space/develop/#install-skill](https://dev.zeronelibrary.space/develop/#install-skill)

## Contributing

Use Node.js 24. Run `npm ci`, `npm run check`, and `npm test` to type-check and bundle both editions and smoke-test their React rendering. See the [contribution guide](CONTRIBUTING.md) for edition, asset, and Agent Skill conventions.

Run `npm run test:browser` with Chrome installed to exercise both editions at 320, 390, 768 and 1440 pixels. The script bundles in memory and cleans up its temporary Chrome profile.

## License

Zerone's original code and documentation are available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for redistributed material.
