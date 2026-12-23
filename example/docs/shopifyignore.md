# .shopifyignore

[Example file](../src/.shopifyignore) · [Environment exclusions](shopify.theme.toml.md) · [Shopify CLI documentation](https://shopify.dev/docs/storefronts/themes/tools/cli)

Place `.shopifyignore` in the directory Shopify CLI serves. The example uses `--path example/src`, so the file is `example/src/.shopifyignore`. Patterns start at the theme root. Do not prepend `example/src/`.

## Shared rules

```gitignore
scripts/*
styles/*
assets/*.map
```

The first two patterns keep frontend inputs separate from compiled outputs. The third excludes external debug maps. Leave the generated CSS, JavaScript, hashed imports and Liquid snippets available for synchronization. Ignoring `assets/*` breaks the normal preview workflow.

Shopify documents literal filenames, wildcard patterns and slash-delimited regular expressions. For example, `templates/product.temp.json` targets a specific template and `config/*_secret.json` targets a filename family. Do not assume every Git ignore feature carries over. Check nested directories against your installed CLI.

## Decide where a rule belongs

| Requirement                                    | Location                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| Exclude a file for everyone using this theme   | `src/.shopifyignore`                                               |
| Exclude a file for a specific store or preview | `ignore` in the selected [TOML environment](shopify.theme.toml.md) |
| Keep local files out of version control        | `.gitignore`                                                       |
| Control what is in a local distribution        | [Shopivite packaging](../../docs/dist.md)                          |

For a store where merchants own settings and page composition, consider these exclusions in each relevant environment.

```toml
[environments.staging]
store = "your-store.myshopify.com"
ignore = [
  "config/settings_data.json",
  "templates/*.json",
  "templates/**/*.json",
  "sections/*.json",
  "locales/*.json",
]
```

This includes section-group JSON and nested templates. Excluding all locale JSON also skips schema translations. Keep `config/settings_schema.json` available when changing the settings schema. If a file must be excluded even without TOML, put the rule in the shared file.

## Verify before syncing

1. Check the actual `--path` and the selected environment.
2. Confirm the rule matches the **output** you intend to exclude. A rule for `styles/` does not exclude compiled CSS in `assets/`.
3. Restart the preview after editing rules. Test with a harmless file on a development store.
4. If a compiled file is missing, check `only` and `ignore` as well as the shared file. Shopify documents combined exclusions for [push](https://shopify.dev/docs/api/shopify-cli/theme/theme-push) and [pull](https://shopify.dev/docs/api/shopify-cli/theme/theme-pull).

Ignore rules do not remove existing remote files or guarantee safe deployment. `--nodelete` prevents deletions during preview, but matching local files can still replace remote content.
