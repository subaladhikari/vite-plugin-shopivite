# shopify.theme.toml reference

[Example](../README.md) · [Template](../shopify.theme.toml.example) · [Preview workflow](shopify-cli.md) · [Shopivite validation](../../src/utils/environment.ts)

Use this file to select a store, theme and synchronization settings without changing Vite configuration. In this checkout, copy `example/shopify.theme.toml.example` to `example/shopify.theme.toml`. In a consuming project put it beside the Vite config, above the theme. Keep the real file out of Git. Do not put a second copy under `src/`.

## Working example

```toml
[environments.default]
store = "your-store.myshopify.com"
live-reload = "hot-reload"
ignore = ["config/settings_data.json", "templates/*.json", "templates/**/*.json", "sections/*.json", "locales/*.json"]

[environments.staging]
store = "your-store.myshopify.com"
theme = "123456789"
live-reload = "full-page"
port = "9293"
ignore = ["config/settings_data.json", "templates/*.json", "templates/**/*.json", "sections/*.json", "locales/*.json"]
```

Replace both stores and the staging ID. Omitting `theme` uses Shopify’s development theme workflow. Use an unpublished target when specifying an ID. Treat each environment as independent and repeat required exclusions. The example omits **all** locale JSON, including schema translations.

From a consuming project with `cli: true`, use `npx shopivite doctor -e staging` to check locally and `npx shopivite dev -e staging` to start syncing. Without `-e`, Shopivite selects `default` when a file exists. Without a file or an explicit environment, the CLI can resolve a store from its session. Restart after changing the file.

## How options work

Shopify environments use long flag names without the leading dashes. Use quoted strings, TOML booleans or arrays for repeatable values. Shopify gives command arguments priority over environment variables, then reads TOML. Shopivite supplies the theme path and `--nodelete`, filters inherited target overrides and selects only one environment. A fixed store in Vite conflicts with a selected environment.

The following inventory covers the flags in Shopify’s [theme dev reference](https://shopify.dev/docs/api/shopify-cli/theme/theme-dev), including flags that must stay outside TOML. For other commands, use the [theme command index](https://shopify.dev/docs/api/shopify-cli/theme) and the [environment rules](https://shopify.dev/docs/storefronts/themes/tools/cli/environments). Each command recognizes its own flag set. Check `shopify theme dev --help` for the installed version.

### Targets and authentication

| Key              | Use                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `store`          | Required in a selected Shopivite environment. Supply a handle or a bare `.myshopify.com` domain without a protocol.                         |
| `theme`          | Optional positive numeric ID, preferably quoted. Native CLI also supports names, but Shopivite requires IDs.                                |
| `auth-alias`     | Select an authenticated Shopify account by alias when supported.                                                                            |
| `password`       | Theme Access password or supported Admin API token. Prefer interactive login or a protected `SHOPIFY_CLI_THEME_TOKEN` environment variable. |
| `store-password` | Storefront visitor password for a password-protected preview. It does not grant theme editing permissions.                                  |
| `listing`        | Choose a listing preset from a multi-preset theme.                                                                                          |

Never commit credentials or paste them into command examples. Avoid mixing account or token overrides across stores. [Shopify CLI authentication](https://shopify.dev/docs/storefronts/themes/tools/cli) explains the access methods.

### Preview and synchronization

| Key                         | Effect                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `live-reload`               | `"hot-reload"` updates supported CSS and sections, `"full-page"` refreshes the browser, `"off"` leaves refreshes to you. |
| `host`                      | Bind address. Keep `"127.0.0.1"` for local-only preview.                                                                 |
| `port`                      | Preview port, normally 9292. Choose an available value from 1 to 65535.                                                  |
| `open`                      | `true` opens the preview in your browser.                                                                                |
| `error-overlay`             | `"default"` shows upload failures in the browser. `"silent"` hides the overlay.                                          |
| `ignore`                    | One pattern or an array of exclusions relative to the theme. See [ignore rules](shopifyignore.md).                       |
| `only`                      | Limit the files considered by the command. Include compiled assets and snippets needed by the preview.                   |
| `nodelete`                  | Preserve remote files deleted locally. Shopivite always passes this flag. It does not prevent overwrites.                |
| `theme-editor-sync`         | Sync Theme Editor changes into local files. Review local changes before enabling.                                        |
| `reconciliation-strategy`   | With editor sync, choose `"keep-local"`, `"keep-remote"` or `"abort"` for JSON conflicts.                                |
| `notify`                    | Send update notifications to a URL or touch a file when idle. Keep notification files outside watched inputs.            |
| `standard-events-inspector` | Include Shopify’s standard events inspector in storefront HTML.                                                          |

### Terminal output and command-only controls

| Flag or key           | Scope                                                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------- |
| `no-color`            | Disable colored terminal output.                                                                            |
| `no-input`            | Suppress prompts and browser authentication. Requires usable noninteractive credentials.                    |
| `json`                | Request structured output where supported. Prefer the direct CLI for automation.                            |
| `json-schema`         | Ask the installed CLI for the command’s JSON schemas. Use directly for inspection.                          |
| `environment` / `-e`  | Select an environment on the command line. Shopivite rejects this inside a target.                          |
| `path`                | Supplied by Shopivite from `themeRoot`. Rejected inside a Shopivite target.                                 |
| `verbose`             | Use directly for troubleshooting. Shopify ignores it in environment tables. Logs may expose sensitive data. |
| `allow-live`          | Blocked by Shopivite. Numeric IDs are checked remotely by Shopify CLI.                                      |
| `allow-custom-checks` | Shopify requires a direct flag or process environment setting. Only use trusted check code.                 |

For a missing environment, verify the spelling of the table header and ensure there is no closer TOML file under the theme. Names must start with a letter or digit and may then contain letters, digits, underscores and hyphens.
