# Zerone library CLI

## Choose the package manager

Read the app's `packageManager` field and lockfile first. Keep the same tool for the entire task. When they disagree or several managers have lockfiles, ask which to keep before installing. Never delete a lockfile to bypass a conflict. Without either signal use the invoking package manager, defaulting to npm.

Choose one row. Replace the prefix `npx zerone` or `npx --no-install zerone` in all examples with the matching local runner after checking the dependency is installed.

| Tool and lockfile | Install the CLI once | Local runner | Build |
| --- | --- | --- | --- |
| npm · package-lock.json or npm-shrinkwrap.json | `npm i -D @zeronelibrary/cli` | `npx --no-install zerone` | `npm run build` |
| pnpm · pnpm-lock.yaml | `pnpm add -D @zeronelibrary/cli` | `pnpm exec zerone` | `pnpm run build` |
| Yarn · yarn.lock | `yarn add -D @zeronelibrary/cli` | `yarn zerone` | `yarn run build` |
| Bun · bun.lock | `bun add -D @zeronelibrary/cli` | `bun run zerone` | `bun run build` |

Keep the lockfile under version control. pnpm may store the resolved commit only in the lockfile. Confirm it matches the intended release. Yarn examples target modern Yarn. If Git repository approval is required, respect the project's policy and ask before allowing the exact repository. For legacy binary `bun.lockb`, ask before migrating to the text lockfile. In a monorepo, check the workspace root first. Automatic package writes require an independent project lockfile. Do not create a nested lockfile to work around this.

## Resolve the stable release

Use the project's distribution channel. For a new public installation, verify `@zeronelibrary/cli` and the intended stable version on the configured registry before installing. For example, use `npm view @zeronelibrary/cli@latest version` for npm. Respect a pinned version or an explicitly authorized test source. Check the resolved dependency and lockfile. For missing packages or access failures, follow [installation recovery](troubleshooting.md#recover-an-installation). Keep existing GitHub installs on their verified channel unless explicitly migrating.

For a GitHub install migrating to npm, first commit or back up the app including its lockfile and .zerone records. Use the project manager to remove only the old zerone-library-source dependency and install @zeronelibrary/cli in the same dependency group. Do not remove copied components. Verify there is only one local zerone executable. Run status and upgrade, review edits and build before committing. Shared workspaces require manual dependency management.

Return to [setup](setup-and-theming.md#install-with-the-cli) for component and CSS imports.

## Choose the operation

Examples assume an installed CLI in an npm app. Substitute the confirmed edition for `2.0`, including `2.0-lite` when selected. Use the installed CLI's supported syntax. A Skill may be ahead of the app.

For an existing installation, inspect `status --json` once per session. Only `releaseCheck.available === true` warrants an upgrade offer. Show `releaseCheck.current` and `releaseCheck.latest` (tag and short commit when present). Ask first and keep the usual interactive review. If offline, disabled, unsupported or unknown, continue without prompting or retrying. Do not upgrade or change package managers automatically.

Use `npx --no-install zerone status` and `npx --no-install zerone doctor` before modifying a project. Check installed command help for compatibility. Inspect `info` for props and sizing before composing controls. Use `token group list` and `token list` to verify local names. Follow the [rename preview and confirmation](theming.md#rename-the-global-brand-palette) before renaming palettes.

<!-- zerone-cli:start -->
### CLI command index

- `zerone init` — Install an entire edition with components, assets, styles and project guidance. Options include `--edition`, `--path`, `--dry-run`, `--yes`, `--json`.
- `zerone add <component...>` — Copy only the requested components and their dependencies. Existing edits are kept. Options include `--edition`, `--path`, `--dry-run`, `--yes`, `--json`.
- `zerone list` — Browse available components. Search by purpose or filter by category. Options include `--edition`, `--search`, `--category`, `--json`.
- `zerone info <component>` — Inspect props, defaults, sizing, composition, dependencies and a usage example. Options include `--edition`, `--json`.
- `zerone status` — Inspect the installation, source, paths, local edits and skill compatibility. Options include `--json`.
- `zerone doctor` — Check project setup, missing files, imports, CSS, tokens, icons and skills. Errors return exit code 1. Options include `--json`, `--ui`.
- `zerone move <folder>` — Move tracked files and assets to a new location under src/. Review custom imports afterwards. Options include `--dry-run`, `--yes`, `--json`.
- `zerone switch` — Change editions while keeping compatible token values. Incompatible edits stop the switch. Options include `--edition`, `--strict`, `--dry-run`, `--yes`, `--json`.
- `zerone update <files...> | --all` — Refresh managed files from the installed CLI. Review the plan before applying. Options include `--edition`, `--all`, `--overwrite`, `--strict`, `--dry-run`, `--yes`, `--json`.
- `zerone upgrade` — Fetch the latest stable release for your installation channel and review new components and tokens. With --yes, accept the proposed additions. Options include `--yes`, `--json`, `--strict`.
- `zerone theme set` — Customize the installed palette or font in place. Preview values before applying. Options include `--color`, `--palette`, `--font`, `--dry-run`, `--yes`, `--json`.
- `zerone token list` — Read actual CSS variables and values from the installed theme, including renamed groups. Options include `--group`, `--search`, `--json`.
- `zerone token group list` — Find current token paths and the number of variables in each group. Options include `--search`, `--json`.
- `zerone token group add <group>` — Restore a pruned token group and the variables it needs. Options include `--and`, `--dry-run`, `--yes`, `--json`.
- `zerone token rename <from> to <to>` — Rename a token path and its references. Future updates reuse the mapping. Options include `--and`, `--apply`, `--dry-run`, `--yes`, `--json`.
- `zerone prune` — Preview unused components and tokens by default. Review dynamic usage before applying. Options include `--apply`, `--verbose`, `--json`, `--dry-run`, `--yes`.
- `zerone prune undo` — Restore the last applied prune and the previous installation record. Options include `--dry-run`, `--yes`, `--json`.
- `zerone skill install [claude]` — Install the bundled skill in .agents/skills or select Claude Code explicitly.
- `zerone skill update [claude]` — Refresh a standalone project skill from the stable release. Locally edited files are preserved. Options include `--yes`, `--json`, `--strict`.

Use `npx zerone <command> --help` for flags and examples. In an installed app, commands infer the saved edition unless switching. Use `--json` for inspection and dry runs. Use `--yes` for ordinary confirmations only.

Keep `.zerone/install.json` in version control. Ignore `.zerone/backups/` in Git and exclude `.zerone/backups/**` from lint and TypeScript checks. Limit TypeScript includes to application sources where possible. Check `zerone doctor` after changes.
<!-- zerone-cli:end -->

## UI diagnostics

Run `npx --no-install zerone doctor --ui` from the installed app. Add `--json` for file paths, line numbers, severity counts and scanned or skipped file counts. This is read-only. Errors exit with code 1. Warnings need review and suggestions identify alternatives that may fit. Ordinary doctor keeps its existing behavior.

The UI scan covers direct imports from the installed path, including named aliases, namespace imports and the conventional @/ mapping to src. It inspects common JSX siblings and simple map expressions. It cannot infer every wrapper, re-export, runtime value or CSS layout. For intentionally custom layouts, document the choice. A parent with `data-zerone-custom` skips repeated-child hints on that parent only. The same attribute on a native control suppresses its replacement suggestion. Keep auditing descendants and visible behavior.

Use `zerone info accordion --json` to inspect the composition metadata and recipe. The module name and its child exports can differ. Read the generated [component recipes](component-usage.md#component-recipes) for the exact examples.

The scan also reviews app CSS and literal JSX styles. For `ui-brand-palette` and `ui-alias-override`, check [Global palettes and Alias bindings](theming.md#palette-and-theme-bindings) before editing. Review suggested roles in both themes. Reports can include unused app stylesheets. Managed UI files and minified stylesheets are excluded.

Read `contrast` separately from scan counts. It compares selected token pairs in Light, explicit Dark and OS Dark. Inspect pairs marked `review` for low contrast and `unverified` for unresolved values. Check the actual rendered surfaces and states even if the command exits successfully.

## Reading update reports

Use `status --json` to compare the running CLI with the recorded Source version and the actual skill files. An unknown version means the record is incomplete. Preserve edited files, review older copies against the intended release and check missing dependencies or CSS imports with `doctor`. Version comparisons are local and do not query the registry.

Review `--dry-run --json` where available. For approved unattended changes, `update`, `upgrade`, `switch`, `skill update` and `theme set` accept `--yes --json`. Inspect `summary.outcome`, `summary.complete` and the paths in `updated`, `removed`, `skipped` and `conflicts`. A safe skip can return exit code 0. With `--strict`, the first four commands exit 1 for skips, conflicts or cancellation. Safe changes may still apply. A clean preview exits 0. Review incomplete reports before continuing. Never force replacement automatically.

Preserve the installation record with the project. It stores the shipped token baseline. In status and doctor reports, `managedTheme` identifies a file matching a recorded CLI theme change. Check `local-edit` separately for user changes or older edits without a matching record.

## Managed paths

Before using path options, check `npx --no-install zerone --help`. Older releases use `src/zerone` and `public/assets/zerone`. If path support is absent, explain the limitation before installing. Never change the project's release just to rename a folder.

On a first interactive `init` or `add`, Enter keeps `zerone`. A custom folder such as `bluesea` installs components at `src/bluesea` and assets at `public/assets/bluesea`. Confirm the summary. Non-interactive runs default to `src/zerone`. For an explicit choice use one of these alternatives with the confirmed edition.

- Full example: `npx zerone init --edition 2.0 --path src/bluesea`
- Selective example: `npx zerone add button modal --edition 2.0-lite --path src/bluesea`

Use a dedicated directory under `src/`. The last segment names the public asset folder. Use letters, digits, hyphens and underscores. Inspect `.zerone/install.json` (fields `paths.components` and `paths.assets`) and `status`. Use the recorded paths for imports, URLs and verification. Keep filenames, the CLI, `.zerone` and Skill folders unchanged. Later commands reuse the paths automatically. Keep app styles and wrappers outside the managed folder.

For an explicitly requested relocation, inspect local edits and run `npx zerone status` first.

- If the saved folder exists, choose an empty destination. If both folders contain files, stop and compare them with the user.
- If the user already renamed the folder in an editor, use the actual new path under `src/`. When the recorded folder is missing, `status` searches for matching installations without writing. Verify the intended copy with the user if several match. Each renamed folder must contain all of its tracked files and at least one unchanged file matching the saved fingerprint. If verification fails, check missing files and backups. Never reinstall over edits or change fingerprints to force a match.

Preview with `npx zerone move src/bluesea --dry-run`, substituting the confirmed target. Review affected imports and asset paths. With permission, run `npx zerone move src/bluesea` and confirm. The CLI backs up affected files, moves tracked files still at the old path, updates supported literal references and records the new paths. Files already moved stay in place. Check custom aliases, computed imports, generated files, manual copies, relative asset references and external configuration separately. Run `status` again and verify local edits, imports, type checks, builds and asset requests.

## Protect work in progress

1. Update only within the requested scope. Inspect the existing diff, installed release, edition, renamed tokens, prune history, local edits and package manager. Check that the installed CLI supports the project's manager before upgrading. Only for an authorized upgrade, if the old CLI requires npm in a non-npm project, install the verified compatible CLI with the project's manager first. Verify the dependency, lockfile, status and app build afterwards.
2. For overlapping edits, test the proposed changes on an isolated copy including the relevant local edits, or preserve a recoverable snapshot first. Never reset, stash or commit someone's work without authorization. Keep the manifest, existing backups and lockfile.
3. Review the proposed changes before confirming. Keep product values and app-added tokens. Examine required dependencies even if optional additions are declined. Preserve skipped edits and unknown versions. Avoid `--overwrite` unless the user explicitly authorizes those replacements after reviewing the diff.
4. For conflicts compare the previous shipped file, current local file and incoming file. Port compatible changes selectively. If the base is unknown or intent conflicts, leave that file intact and report it. Check `.zerone/backups/` for saved replacements. A backup does not cover every app edit.
5. Rerun status, inspect the diff, type-check and build. Verify customized controls, both themes, fonts, responsive layouts and asset paths. Report what changed, what was skipped and any manual merge still needed.

## Install or refresh the Skill

If the Skill is already available, skip registration. For a standalone project install from the [verified npm distribution](#resolve-the-stable-release), choose the matching column. These commands target the current project independently of the UI library.

| Action | Shared project copy including Codex | Claude Code |
| --- | --- | --- |
| Install | `npx -y @zeronelibrary/cli@latest skill install` | `npx -y @zeronelibrary/cli@latest skill install claude` |
| Update | `npx -y @zeronelibrary/cli@latest skill update` | `npx -y @zeronelibrary/cli@latest skill update claude` |

For standalone use without a local CLI, replace `npx -y @zeronelibrary/cli@latest` in the table with the matching runner below. Keep the same skill arguments. If the package is unavailable, follow [installation recovery](troubleshooting.md#recover-an-installation). An authorized release ZIP can be registered manually using the [project paths](setup-and-theming.md#register-the-agent-skill).

- pnpm — `pnpm dlx @zeronelibrary/cli@latest`
- Yarn — `yarn dlx @zeronelibrary/cli@latest`
- Bun — `bun x @zeronelibrary/cli@latest`

With the local CLI, use `npx --no-install zerone skill install` or `skill update` with the same optional `claude` argument. Check [project paths](setup-and-theming.md#register-the-agent-skill) and preserve local instructions. For a personal Codex install, place the complete verified bundle folder under `$CODEX_HOME/skills/zerone-library` (default `~/.codex/skills/zerone-library`). Project updates do not refresh this personal copy. Compare and back up personal edits before replacing it. Avoid duplicate registrations.
