import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { defineConfig } from 'vite'
import { opening } from './demo/opening'
import { LANGS, type Lang, isLang, learn, speak } from './src/core/lang'
import done from './src/limbi/gata.json'
import { pseudo } from './src/limbi/pseudo'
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
      // Câte o pagină pe limbă, cu aceleași fișiere: limba se citește din `<html lang>`.
      const read = async (file: string) => JSON.parse(await readFile(at(file), 'utf8'))
      const more = [...done, ...(process.env.THINKFOLD_LIMBI?.split(',') ?? [])].filter(isLang)
      for (const code of new Set<Lang>(['ro', ...more])) {
        // `xx` nu are fișier de traduceri: se face din chei.
        if (code === 'xx') learn(code, Object.fromEntries(Object.keys(await read('src/limbi/_sursa/demo.json')).map((key) => [key, pseudo(key)])))
        else if (code !== 'ro') learn(code, await read(`src/limbi/${code}/demo.json`))
        speak(code)
        const [wait, script] = opening()
        await mkdir(at(`site/out/${code}/demo`), { recursive: true })
        await writeFile(at(`site/out/${code}/demo/index.html`), html.replace('<html lang="en">', `<html lang="${LANGS[code].tag}">`)
          .replace('Opening the demo…', wait).replace('The demo needs JavaScript. <a href="/">', `${script} <a href="/${code}">`))
      }
      // Aceleași fonturi Excalidraw ca în aplicație (`scripts/assets.mjs`), servite de la noi.
      const fonts = at('node_modules/@excalidraw/excalidraw/dist/prod/fonts')
      await cp(fonts, at('site/out/excalidraw/fonts'), { recursive: true, filter: (f) => path.basename(f) !== 'Xiaolai' })
    },
  }],
})
