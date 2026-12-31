# Troubleshooting Zerone library

Start with the smallest failing step. Record the command, working directory, edition and actual error. Keep private tokens and credentials out of logs and client code.

| Symptom | Check and recover |
| --- | --- |
| Missing package.json or ENOENT | Locate the app package in the workspace. Change into its directory. Only scaffold if the user needs a new app. |
| npm cannot determine executable | Check the local `@zeronelibrary/cli` dependency (legacy GitHub installs use `zerone-library-source`) and `node_modules/.bin/zerone`. Restore dependencies using the existing lockfile or [install the verified CLI](cli.md#resolve-the-stable-release). Use `npx --no-install zerone status`. |
| Status missing files or reporting the wrong edition | Compare actual imports with the manifest and [managed paths](cli.md#managed-paths). Distinguish a manual copy from a selective install. Avoid running init over either. |
| Folder renamed in an editor | Run `npx zerone status`. Verify the suggested folder, then preview `npx zerone move src/bluesea --dry-run` with the actual path. Follow [manual rename recovery](cli.md#managed-paths) before other maintenance. |
| Component, prop or command missing | Compare installed source and CLI list with the matching release. Check casing and sibling dependencies. Use [selective add](component-usage.md#add-a-missing-component) for absent modules. Discuss an upgrade if the API is newer. |
| Component unstyled or wrong size | Check entry imports, sibling CSS, computed variables, edition mismatches, global resets, parent constraints and state selectors before overriding internals. |
| Font differs | Check font requests and weights, computed family, token order and [font role bindings](typography.md#customize-the-font-family). CSS declarations alone do not load Inter. |
| Icon or image missing | Check [Lucide named imports](icons.md), the installed dependency, public base URL and the asset folder reported by `status` (default `public/assets/zerone/`). Inspect actual network requests before replacing artwork. |
| Theme switch changes the control only | Connect the callback to the app theme, inspect the root `data-theme` attribute, persisted choice and scoped overrides. Test reload and both modes. |
| Field blends into its parent | Check [inverse field variants](component-usage.md#fields-on-grey-surfaces) and the active surface. Verify focus and validation independently. |
| Update blocked or skipped | Review the [maintenance procedure](cli.md#protect-work-in-progress). Preserve user files and report the exact conflict. |
| Skill missing or stale | Check the active personal or project folder, `SKILL.md` name and adjacent references. Update that same scope, then try a new turn. |

## Recover an installation

Identify the failing step (registry lookup, package download, GitHub release, dependency install or executable). Check the requested name, version, lockfile, project registry and scope mapping. Read only the settings needed for diagnosis. Keep credentials out of chat.

| Evidence | Next step |
| --- | --- |
| DNS failure, timeout, proxy or certificate error | Check connectivity to the intended host, configured proxy and trust settings. Retry a transient failure on the same channel. Keep TLS verification enabled. |
| 401 or 403 | Check account access to the exact registry or repository. If needed, ask the user to sign in through the provider. |
| 404 or no matching version | Check spelling, scope, registry, available versions and exact tag or asset URL. Private resources can return 404. Successful Git access alone does not establish release download access. Distinguish missing access from an unpublished or unavailable version before proposing a remedy. |
| CLI unavailable but the app is installed | Inspect existing components and CSS. Continue independent work with verified local files. Report which checks or missing components are blocked. A standalone skill ZIP supplies instructions and CSS references only. |

Use an alternative registry, release or local checkout only with explicit authorization and verified provenance. Never substitute a similarly named package, change registry defaults, silently downgrade or fabricate Zerone components. If blocked, explain the effect and request the smallest missing access or source decision. After recovery verify the resolved version, rerun the failed step, then check `status`, `doctor` and the relevant [implementation checks](implementation-audit.md) in the installed app.
