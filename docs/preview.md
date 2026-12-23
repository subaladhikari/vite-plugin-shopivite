# Preview troubleshooting

## The browser still shows old code

1. Confirm the changed source belongs to an entry or its dependency graph. Check the compiled file in the theme’s assets directory. Unchanged bytes deliberately keep their timestamp.
2. Check Shopify CLI output, the selected environment and ignore patterns. Open the preview URL reported by the running CLI.
3. For a full refresh on changes, set `live-reload = "full-page"` in the selected TOML environment. With the default hot reload mode, try a manual refresh after sync.

## Observing idle time

Shopify CLI accepts a notification file. To try this from a project containing src, create a local .shopivite directory beside src and add this setting inside the existing environment table in shopify.theme.toml.

```toml
notify = ".shopivite/shopify-ready"
```

Keep this file out of version control and outside the served theme. For a theme at the project root, use an absolute path outside the project. A timestamp change indicates CLI idle time. Check the CLI output for upload errors. The file does not trigger browser refresh. Leave reload control with [Shopify CLI](https://shopify.dev/docs/api/shopify-cli/theme/theme-dev).

## Sections stop responding in the editor

The editor can replace a section without reloading the document. Use [Shopify’s editor events](https://shopify.dev/docs/storefronts/themes/best-practices/editor/integrate-sections-and-blocks) to initialize the replacement on `shopify:section:load` and release listeners, timers and observers on `shopify:section:unload`. Scope work to `event.target` and keep initial page setup separate.

Test by adding a section, changing a setting twice and removing it. Check that each interaction runs once and neighboring sections still respond.
