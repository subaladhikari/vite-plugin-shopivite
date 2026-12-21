import { defineConfig } from 'vite'
import shopify from 'shopivite'

export default defineConfig({
  root: import.meta.dirname,
  plugins: [shopify()],
  build: {
    rolldownOptions: {
      // Horizon resolves these imports through snippets/scripts.liquid.
      external: id => id.startsWith('@theme/') || id === '@shopify/events',
    },
  },
})
