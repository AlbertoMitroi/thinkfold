import type { MetadataRoute } from 'next'
import { pick } from '../core/lang'
import { pageLang } from '../server/page-lang'
/** Ca Thinkfold să se poată pune pe ecranul principal al telefonului sau în Dock, cu iconița lui. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const lang = await pageLang()
  const say = pick(lang)
  return {
    name: 'Thinkfold', short_name: 'Thinkfold', description: say('Al doilea creier, pe calculatorul tău.', 'A second brain, on your own computer.'), lang,
    id: '/acasa', start_url: '/acasa', scope: '/', display: 'standalone', background_color: '#e3f1ff', theme_color: '#8edfff',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [{ name: say('Azi', 'Today'), url: '/azi' }, { name: say('De făcut', 'To do'), url: '/de-facut' }],
  }
}
