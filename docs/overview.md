# Shopivite overview

Shopivite connects Vite 8 to Shopify themes. Vite writes browser-ready files into the theme’s `assets/` directory. Shopify CLI serves that same theme and synchronizes changes. Liquid references stable entry filenames in both development and production. There is no Vite web server, second reload client, or runtime manifest lookup.

Explore [named bundles and Liquid](bundles.md), [build recovery](dist.md) and [preview troubleshooting](preview.md).

## Start here

- **Trying this repository?** Follow the [Horizon example](../example/README.md). The example uses two terminals by default.
- **Adding Shopivite to a theme?** Follow [Vite setup](../example/docs/vite-setup.md), then check the [source tree](../example/docs/src-setup.md).
- **Connecting a store?** Read [Shopify CLI](../example/docs/shopify-cli.md), [theme environments](../example/docs/shopify.theme.toml.md) and [ignore rules](../example/docs/shopifyignore.md) before uploading.
- **Changing the plugin?** Start with [the factory](../src/index.ts), [public types](../src/types.ts) and [option validation](../src/options.ts).

## What runs when

The default export returns Vite build plugins that share one context per factory call. Vite resolves the project configuration first. Shopivite then validates the theme paths and entries. During output, CSS handling precedes asset validation. After writing, the sequential hooks perform cleanup, create missing snippets and then package or preview the theme.

| Scope | Responsibility | Implementation |
| --- | --- | --- |
| [Configuration](config.md) | Resolve paths, merge entries and aliases, name outputs | [config.ts](../src/plugins/config.ts) |
| [Assets](assets.md) | Validate targets, skip identical watch outputs, clean stale files | [assets.ts](../src/plugins/assets.ts) |
| [Snippets](snippets.md) | Create editable snippets and refresh the optional bundle loader | [snippets.ts](../src/plugins/snippets.ts) |
| [Distribution](dist.md) | Stage and replace an owned production directory | [dist.ts](../src/plugins/dist.ts) |
| [Preview](cli.md) | Launch and stop the project’s Shopify CLI | [cli.ts](../src/plugins/cli.ts) |

| Invocation in a consuming project | Result |
| --- | --- |
| `npx shopivite init` | Scaffold missing integration files. Supports `--ts` and `--theme-root`. |
| `npx shopivite doctor [-e name]` | Check local prerequisites. Errors exit nonzero. No remote verification. |
| `npx shopivite dev [-e name]` | Development watcher with Shopify CLI enabled. Requires `cli: true` or a fixed store. |
| `npx vite build --watch --mode development` | Watch assets. Runs a preview only if the plugin’s CLI integration is enabled. |
| `npx shopivite check [--dist]` | Run Shopify Theme Check on the source or package |
| `npx shopivite build` | One production compilation, followed by packaging unless disabled. No upload. |
| `npx shopivite --help` / `--version` | Show command usage or installed version. |

See [command routing](../src/command.ts) and [command implementations](../src/commands/). Setup and diagnosis load project configuration, so run them in trusted projects.

## Working in the package repository

Use Node 22.12+ and run `npm ci`. The root `npm run dev` watches the plugin’s TypeScript source. `npm run build` compiles the npm package. After building Shopivite, install the example dependencies with `npm --prefix example ci`. Use `npm run example:dev` and `npm run example:build` for the example theme.

Before submitting a change run `npm run typecheck`, `npm test`, `npm run build` and `npm run test:pack` in order. The last command installs the package into a temporary consumer using npm and exercises a simulated CLI. Actual store login, synchronization and browser reload require separate checks on a development store.

Keep hand-authored assets outside the reserved namespace. Use one writer per theme. Never replace existing snippets during regeneration. Keep generated distribution files separate from source files. The [tests](../test/) exercise these boundaries.
