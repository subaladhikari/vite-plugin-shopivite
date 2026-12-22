# Asset writes and cleanup

[Overview](overview.md) · [Source](../src/plugins/assets.ts) · [Cleanup tests](../test/cleanup.test.ts) · [Reload tests](../test/reload.test.ts)

`shopivite:assets` protects the shared theme assets directory. It never empties the whole directory. Treat these three filename families as disposable Shopivite output.

| Reserved family | Example |
| --- | --- |
| `shopivite-scripts.*` | `shopivite-scripts.main.js`, dynamic chunks and maps |
| `shopivite-styles.*` | `shopivite-styles.main.css` and explicit stylesheet entries |
| `shopivite.*` | `shopivite.logo.<hash>.svg` |

A hand-written file matching a reserved pattern can be overwritten or deleted. Keep independent assets under other names.

## Write lifecycle

- **Before building**, check the theme and asset directories. Existing links or non-directory targets are rejected.
- **Before writing**, validate flat names, case-insensitive duplicates and file targets. Another plugin emitting `icons.svg` needs `shopivite({ pluginAssets: ['icons.svg'] })`. This permits overwriting that regular file. Shopivite does not clean it up.
- **During watch**, compare same-sized generated output with the bytes on disk. Skip identical files to avoid triggering unnecessary Shopify CLI updates. Missing or edited files are written again. Later output hooks can see a reduced bundle.
- **After writing**, include skipped outputs in the active inventory. Scan reserved files on the first write, then compare against the prior inventory in memory. A restart discovers externally added reserved files.

A missing stale file is harmless. A locked stale file produces a warning and a retry on the next watch build. One-off builds fail on that error before distribution packaging. No persistent asset manifest is required.

## Troubleshooting

If a file disappears, check the prefix and the build inputs. If CSS edits cause extra refreshes, inspect which outputs changed and verify `assets/*.map` is excluded in [Shopify CLI](../example/docs/shopifyignore.md). The cleanup hook operates locally. Preview synchronization uses `--nodelete`, so stale remote assets may remain.
