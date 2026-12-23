import type { MetadataRoute } from 'next'
import { find } from '../../src/ui/site/pages'

export const dynamic = 'force-static'
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Thinkfold', short_name: 'Thinkfold', description: find('/', 'en').description, lang: 'en', start_url: '/', display: 'browser', background_color: '#8edfff', theme_color: '#8edfff',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  }
}
