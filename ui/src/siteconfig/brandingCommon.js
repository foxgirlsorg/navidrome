import { baseUrl } from '../utils'

export const SITECONFIG_URL = '/api/siteconfig'
export const BRANDING_URL = '/api/siteconfig/branding'
export const MAX_ASSET_BYTES = 8 * 1024 * 1024
export const ASSET_TYPES = 'image/png,image/jpeg,image/webp,image/gif'

export const errorMessage = (e) => (e && e.body && e.body.error) || e.message

// Matches the URL the server hands out in branding.assets; empty when unset
export const assetUrl = (slot, asset) =>
  asset
    ? baseUrl(`/app/branding/${slot}?v=${encodeURIComponent(asset.updatedAt)}`)
    : ''

export const ASSET_FALLBACKS = {
  share_logo: {
    label: 'Share page logo',
    help: 'Small logo shown above the shared player.',
  },
  share_background: {
    label: 'Share page background',
    help: 'Full-page image behind the shared player. Shown under the background colour if both are set.',
  },
}
