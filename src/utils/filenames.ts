import { prefix } from '../constants'

/**
 * Keep entry filenames stable for Liquid references and hash dependent chunks for cache invalidation.
 */
export function filenames(styles: Set<string>, paired: Map<string, string>) {
  return {
    entryFileNames: prefix + '-scripts.[name].js',
    chunkFileNames: prefix + '-scripts.[name].[hash].js',

    assetFileNames({ names }: { names: string[] }) {
      if (names.includes('global.css')) {
        return prefix + '-styles.main.css'
      }

      // Only explicitly registered stylesheets get stable names. CSS imported by chunks keeps its hash.
      const entry = names.find((name) => styles.has(name))
      if (entry) {
        return prefix + '-styles.' + (paired.get(entry) ?? entry)
      }
      return names.some((name) => name.endsWith('.css'))
        ? prefix + '-styles.[name].[hash].css'
        : prefix + '.[name].[hash][extname]'
    },
  }
}
