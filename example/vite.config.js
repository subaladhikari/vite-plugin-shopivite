import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import shopivite from 'vite-plugin-shopivite';

// Tailwind tracks existing files. Watch source directories for newly created templates too.
function watchThemeSources() {
  return {
    name: 'example:watch-theme-sources',
    apply: 'build',
    transform(_, id) {
      if (!this.meta.watchMode || !id.endsWith('/styles/main.css')) return;
      for (const folder of ['blocks', 'layout', 'sections', 'snippets', 'templates', 'scripts']) {
        this.addWatchFile(resolve(import.meta.dirname, 'src', folder));
      }
    },
  };
}

export default defineConfig({
  root: import.meta.dirname,
  plugins: [watchThemeSources(), tailwindcss(), shopivite()],
  build: {
    rolldownOptions: {
      // Horizon resolves these imports through snippets/scripts.liquid.
      external: (id) => id.startsWith('@theme/') || id === '@shopify/events',
    },
  },
});
