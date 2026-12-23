import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { defineConfig } from 'vite'
import { BOOT } from './src/ui/boot'

const at = (p: string) => path.join(import.meta.dirname, p)
const out = at('site/out/demo')

/** Demo-ul: interfața adevărată, în browser, fără server. Se construiește după `next build site`, peste `site/out`. */
export default defineConfig({
  root: at('demo'),
  base: '/demo/',
  publicDir: false,
  define: { 'process.env.IS_PREACT': '"false"' },
  resolve: {
    alias: [
      { find: /^next\/(link|dynamic|navigation)$/, replacement: at('demo/next/$1') },
      // În browser nu există calculator de legat.
      { find: /^\.\/computer$/, replacement: at('demo/computer.tsx') },
    ],
  },
  build: { outDir: out, emptyOutDir: true, chunkSizeWarningLimit: 4000, rolldownOptions: { onLog: (level, log, keep) => { if (log.code !== 'MODULE_LEVEL_DIRECTIVE') keep(level, log) } } },
  plugins: [{
    // Excalidraw ciuntește fonturile din SVG cu un WebAssembly de 700 KB comprimat. În demo le punem întregi (zeci de KB).
    name: 'thinkfold-demo-fonts',
    enforce: 'pre',
    resolveId: (id) => (id.endsWith('/subset-shared.chunk.js') ? at('demo/fonts.ts') : null),
  }, {
    name: 'thinkfold-demo',
    apply: 'build',
    async closeBundle() {
      // Scriptul de dinaintea primei desenări stă în fișier, ca politica paginii să nu permită scripturi în pagină.
      await writeFile(path.join(out, 'boot.js'), BOOT.replaceAll('localStorage', 'sessionStorage'))
      const html = await readFile(path.join(out, 'index.html'), 'utf8')
      await mkdir(at('site/out/ro/demo'), { recursive: true })
      await writeFile(at('site/out/ro/demo/index.html'), html.replace('<html lang="en">', '<html lang="ro">').replace('Opening the demo…', 'Se deschide demo-ul…').replace('The demo needs JavaScript. <a href="/">', 'Demo-ul are nevoie de JavaScript. <a href="/ro">'))
      // Aceleași fonturi Excalidraw ca în aplicație (`scripts/assets.mjs`), servite de la noi.
      const fonts = at('node_modules/@excalidraw/excalidraw/dist/prod/fonts')
      await cp(fonts, at('site/out/excalidraw/fonts'), { recursive: true, filter: (f) => path.basename(f) !== 'Xiaolai' })
    },
  }],
})
