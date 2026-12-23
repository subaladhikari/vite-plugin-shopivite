# Production distribution

[Overview](overview.md) · [Source](../src/plugins/dist.ts) · [Folder list](../src/constants.ts) · [Tests](../test/dist.test.ts)

`shopivite:dist` packages the theme only for production builds that write to disk without a watcher. `shopivite({ dist: false })` omits this plugin. The [build command](../src/commands/build.ts) disables watch mode and runs Vite once.

## Input and output

With the defaults, Vite compiles into `src/assets/` and Shopivite stages a copy of the theme for `dist/`. Use `dist: './release'` for another destination. Both the source and staged theme must contain `layout/theme.liquid` and `config/settings_schema.json`.

The package includes existing `assets`, `blocks`, `config`, `layout`, `locales`, `sections`, `snippets` and `templates` directories. Top-level tooling and frontend source directories stay outside. External `.map` files are excluded. Inline source maps are rejected during packaging.

**Review merchant data separately.** Shopify CLI ignore rules do not filter this local copy. Settings, translations, section groups and templates may all be present. Building does not push files or contact Shopify.

## Replacement safety

1. Resolve physical paths and reject overlapping source and destination directories. Linked files and folders inside the staged source are rejected.
2. Allow a missing or empty destination. A populated package must match its sibling ownership record, for example `.dist.shopivite.json`, and retain the expected theme structure.
3. Stage the next theme beside the destination, validate it and recheck the destination. Move the old package aside, install the staged package and update its record. Restoration is attempted if replacement fails.

Keep `.*.shopivite.json` out of Git. The record identifies the source and output directory on this machine. It does not protect manual edits inside an owned directory. Treat generated output as disposable.

If upgrading from 1.0.0 or moving a project, back up the existing output and move any old record aside with it. Rebuild into a fresh directory. Never fabricate an ownership record to bypass a refusal. A failed package can leave newly compiled files in the source theme because asset writes occur first.

## Concurrent builds and recovery

A writing build locks the physical theme using a sibling directory such as `src.shopivite-lock`. Stop the watcher before a production build. Dry runs skip locking. A dead PID can be reclaimed on the same host. Inspect incomplete locks manually and confirm no writer remains before moving one aside.

For production packaging, Shopivite backs up affected assets and the optional generated loader before Vite writes. A failed package restores those files when the build closes. Editable snippets created during the attempt remain. Watch mode and asset-only builds skip this backup.

If the process is killed or restoration fails, preserve any sibling `src.shopivite-backup-*` folder. Stop all writers, copy the current theme to safety and inspect files.json. Each key is relative to the theme. A number string identifies the backup file to copy back. A null value means the path was absent before this build. Check for subsequent edits before removing a new file. Verify the theme before discarding backups.
