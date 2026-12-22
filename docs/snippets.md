# Liquid snippet generation

[Overview](overview.md) · [Source](../src/plugins/snippets.ts) · [Tests](../test/snippets.test.ts)

`shopivite:snippets` creates two loaders under the resolved theme’s `snippets/` folder after a successful asset write. [Initialization](../src/commands/init.ts) uses the same templates. Each generated file starts with a Liquid comment explaining that it is safe to edit.

| File | Main asset | Loading mechanism |
| --- | --- | --- |
| `shopivite-styles.liquid` | `shopivite-styles.main.css` | `asset_url` and `stylesheet_tag` |
| `shopivite-scripts.liquid` | `shopivite-scripts.main.js` | Module script using `asset_url` |

Place these calls once in the layout’s head. Check for existing direct asset tags first to avoid loading the same file twice.

```liquid
{% render 'shopivite-styles' %}
{% render 'shopivite-scripts' %}
```

The plugin does not edit layouts. See the [example layout](../example/src/layout/theme.liquid).

## Ownership and regeneration

- Missing files are created independently. Existing content, including an empty file, is preserved.
- Exclusive writes protect files created between checking and writing. The snippets directory must be a real directory.
- To regenerate one loader, back up any edits, remove only that loader and run another build. Watch mode recreates it on the next successful output.
- In-memory builds skip creation. Production packaging runs after creation.

Additional entrypoints require explicit Liquid references. When styling is missing, check the filename in `assets/`, confirm the layout renders the loader and review [CSS diagnostics](config.md).
