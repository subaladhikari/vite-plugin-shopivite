# Horizon starter with Shopivite and Tailwind CSS

[Vite and Tailwind](docs/vite-setup.md) · [Source folders](docs/src-setup.md) · [Shopify CLI](docs/shopify-cli.md) · [Theme environments](docs/shopify.theme.toml.md) · [Ignore rules](docs/shopifyignore.md)

## Install from this repository

Use Node.js 22.12+ and npm. The example links Shopivite from the parent package with `file:..`. Build it before installing the example so npm can link its CLI.

```sh
npm ci
npm run build
cd example
npm ci
npm run doctor
```

## Develop from the example directory

Run `npm run dev` to watch sources and write assets into `src/assets/`. This works offline. Vite loads Tailwind through `@tailwindcss/vite`. The body in [theme.liquid](src/layout/theme.liquid) uses `tw:bg-white`. Try a complete utility name such as `tw:md:flex` in a section. [main.css](src/styles/main.css) leaves Horizon’s base styles intact by excluding Preflight.

To preview, copy `shopify.theme.toml.example` to `shopify.theme.toml`, set your store and review the ignore lists before syncing. The sample excludes all locale JSON, including schema translations. Once the first build finishes, open another terminal in this directory and run `npm run preview -- --environment default`. This starts Shopify CLI and uploads theme files. For staging, set an unpublished theme ID and select `--environment staging`.

Stop both processes before running `npm run build` to package the theme in `dist/`. Run `npm run check` for Theme Check on the source or `npm run check -- --dist` on the package.

## Formatting and Theme Check

Open the example folder in VS Code to see the recommended extensions. Shopify Liquid provides Liquid language support and editor diagnostics. Use the locally installed Prettier with the Shopify Liquid plugin for consistent formatting. EditorConfig sets two-space indentation, LF endings and a width of 120 for Liquid and 100 for scripts and CSS.

- Run `npm run format:check` to report formatting differences without writing files.
- Run `npx prettier --write src/layout/theme.liquid` for one file. Use `npm run format` to reformat the entire example, including Horizon Liquid files.
- Run `npm run check` to lint the theme with Shopify CLI. Formatting and Theme Check are independent.

[Prettier exclusions](.prettierignore) protect the assets directory, the generated bundle loader, local store data, JSON templates, section groups and translations. The two editable Shopivite snippets remain eligible for formatting.

## Copy into a new project

Run `npm pack` in the Shopivite repository root. Copy the example’s tracked files into the new project. From the new project, run `npm install -D /path/to/shopivite-1.0.2.tgz` with the actual archive path to replace the parent link. Keep the archive accessible to future installs and commit the updated manifest and lockfile. Configure your own local TOML before previewing.
