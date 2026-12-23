# Shopify CLI preview workflow

[Example](../README.md) · [Shopivite preview internals](../../docs/cli.md) · [Shopify theme dev](https://shopify.dev/docs/api/shopify-cli/theme/theme-dev)

Shopify CLI owns authentication, theme synchronization and browser previews. Vite compiles into `assets/`. Choose one workflow below so only one watcher writes to the theme.

## This repository: two terminals

From the repository root, run the following in terminal one. The example config uses `shopivite()` with CLI integration disabled.

```sh
npm ci
npm run build
npm --prefix example ci
npm run example:dev
```

Copy [the template](../shopify.theme.toml.example) to `example/shopify.theme.toml`. Set the store and review [shared exclusions](shopifyignore.md) and [environment rules](shopify.theme.toml.md). The example installs Shopify CLI locally. In terminal two, after the first build succeeds:

```sh
npm --prefix example run preview -- --environment default
```

This uploads local files. Sign in when prompted. Use the local URL printed by the CLI, usually `http://127.0.0.1:9292`. For staging, stop the first preview and replace `default` with `staging` after checking the theme ID. Use Ctrl+C in both terminals before packaging.

## Consuming project: one command

Install `@shopify/cli` in the theme project and enable `shopivite({ cli: true })` in [Vite setup](vite-setup.md). A global installation alone does not satisfy the integrated launcher.

```sh
npm install -D @shopify/cli
npx shopivite doctor -e staging
npx shopivite dev -e staging
```

Omit `-e staging` to use the default environment. The doctor checks local setup only. The dev command starts Shopify CLI after the first successful compilation and reuses it until shutdown. If the CLI exits unexpectedly, the command stops. Fix the error and restart.

## Troubleshooting

| Symptom                              | First check                                                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Unknown environment                  | Confirm the selected table exists beside the Vite config.                                                                 |
| Login failed                         | Confirm the account has theme access to the intended store. A storefront password is different from a Theme Access token. |
| Wrong store                          | Stop syncing. Check the environment, account and any inherited Shopify variables.                                         |
| CSS stays stale                      | Check the generated stylesheet, Liquid reference, ignore patterns and local preview URL.                                  |
| JavaScript changed without a refresh | Set `live-reload = "full-page"` in the environment and restart, or refresh manually after synchronization.                |
| Preview port taken                   | Set another `port` in TOML.                                                                                               |
| Stale remote files                   | `--nodelete` preserves them. Local cleanup and remote deletion are separate.                                              |

## Useful Shopify commands

- [theme list](https://shopify.dev/docs/api/shopify-cli/theme/theme-list) identifies themes and their roles.
- [theme check](https://shopify.dev/docs/api/shopify-cli/theme/theme-check) analyzes theme files. Run `shopify theme check --path example/src` from this repo.
- [theme info](https://shopify.dev/docs/api/shopify-cli/theme/theme-info) reports theme context.
- [All theme commands](https://shopify.dev/docs/api/shopify-cli/theme) lists other operations and their flags.

Shopivite’s build command creates a local package. It does not push, publish or back up a store.
