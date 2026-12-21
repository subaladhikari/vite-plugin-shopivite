/**
 * Only files in this namespace are eligible for automatic cleanup.
 */
export const prefix = 'shopivite'

/**
 * Copy only Shopify theme directories so build inputs stay out of the release.
 */
export const folders = [
  'assets',
  'blocks',
  'config',
  'layout',
  'locales',
  'sections',
  'snippets',
  'templates',
] as const

/**
 * Minimum files checked before replacing a packaged theme.
 */
export const required = ['layout/theme.liquid', 'config/settings_schema.json']
