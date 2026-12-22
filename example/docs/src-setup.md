# Setting up the theme source

[Example source](../src/) · [Vite setup](vite-setup.md) · [Snippet behavior](../../docs/snippets.md)

The theme root is the directory Shopify CLI serves. In this repository it is `example/src/`. In a consuming project it defaults to `src/` relative to Vite’s root.

```text
project/
├── vite.config.mjs
├── shopify.theme.toml
└── src/
    ├── .shopifyignore
    ├── assets/
    ├── config/settings_schema.json
    ├── layout/theme.liquid
    ├── scripts/main.js
    ├── styles/main.css
    ├── snippets/
    │   ├── shopivite-scripts.liquid
    │   └── shopivite-styles.liquid
    ├── blocks/
    ├── locales/
    ├── sections/
    └── templates/
```

## What you maintain

- **Scripts:** Choose exactly one of `scripts/main.js` or `scripts/main.ts`. The `@scripts` alias points to that directory. Organize supporting modules as your project requires.
- **Styles:** Provide `styles/main.css`. The `@styles` alias points to the styles directory. Bring shared styles into the main stylesheet or declare [additional entries](vite-setup.md). No automatic page scanning occurs.
- **Theme files:** Supply the Shopify layout, settings schema, Liquid and JSON needed by your theme. The packager checks for the two files shown under `layout/` and `config/`. Those checks alone do not establish that Shopify accepts the theme.
- **Static assets:** Keep existing images, scripts and styles in `assets/` outside the reserved prefixes. See [cleanup rules](../../docs/assets.md).
- **Sync policy:** Keep [.shopifyignore](shopifyignore.md) inside the theme and [shopify.theme.toml](shopify.theme.toml.md) beside the Vite config.

## What Shopivite creates

The first successful write generates `assets/shopivite-scripts.main.js` and `assets/shopivite-styles.main.css`. The plugin also creates missing loaders in `snippets/`. Existing snippets are yours to edit. Add the following once to the head of [the layout](../src/layout/theme.liquid) if missing.

```liquid
{% render 'shopivite-styles' %}
{% render 'shopivite-scripts' %}
```

## Check the setup

1. In a consuming project, run `npx shopivite doctor`. Supply any missing theme files. Initialization creates integration files only.
2. Compile the theme. Confirm both main assets exist and the layout loads each once.
3. Start the [preview](shopify-cli.md). Edit a style in `styles/main.css` and check the local preview after synchronization.
4. Stop the watcher. Run the production build and inspect the [distribution](../../docs/dist.md) before sharing it. Keep authoring changes in the source tree.
