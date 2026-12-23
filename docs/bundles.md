# Named bundles and Liquid

Set `bundles` when you want Shopivite to manage a Liquid lookup for explicit entries. The default setup stays unchanged. An empty object enables the loader for main alone.

```js
shopivite({
  bundles: {
    product: { script: 'scripts/product.ts', style: 'styles/product.css' },
    typography: { style: 'styles/typography.css' },
  },
})
```

Paths start at `themeRoot`. Each entry accepts a JS or TS script, a CSS file, or both. Names start with a letter or digit and allow underscores and hyphens. Avoid duplicate paths, case-only differences and the reserved names main and global. Extra Vite inputs still resolve from the Vite root and need their own Liquid references.

## Rendering

After building, choose where to render each entry. For example, a product layout can load styles in the head and scripts at the bottom.

```liquid
{% render 'shopivite-assets', entry: 'typography' %}
{% render 'shopivite-assets', entry: 'product', type: 'style' %}
{% render 'shopivite-assets', entry: 'product', type: 'script' %}
```

Request `type: 'preload'` separately in the head to hint at shared, statically imported JavaScript chunks. This produces no tags for lazy or external imports.

Omit type to render styles followed by the module script. Use `entry: 'main'` in place of the original main snippet calls if you want automatic CSS dependency handling for main. Avoid rendering both forms for the same entry.

The loader includes the declared stylesheet and follows static script imports, deduplicating CSS per entry. Vite loads lazy dependencies on demand. Shopivite keeps hashed chunks and other emitted assets during cleanup. No filesystem scan selects page entries.

## Ownership

Shopivite refreshes `snippets/shopivite-assets.liquid` only when its contents change. Its first line identifies it as generated. Keep custom Liquid in a separate snippet. An unmarked file blocks the build. The two [editable snippets](snippets.md) remain create-once files.

When disabling bundles, remove Liquid calls and the generated loader together. The next build can prune assets referenced by the old loader.
