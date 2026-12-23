import path from 'node:path'
import type { NextConfig } from 'next'

/** Varianta publică: doar paginile de prezentare, ca fișiere statice în `site/out`. Fără aplicație și fără `/api`. Antetele și mutările sunt în `vercel.json`. */
const config: NextConfig = {
  output: 'export',
  devIndicators: false,
  agentRules: false,
  // Site-ul are două layouturi, câte unul pe limbă, deci pagina 404 e una globală.
  experimental: { agentUpgrade: false, globalNotFound: true },
  typescript: { tsconfigPath: '../tsconfig.json' },
  turbopack: { root: path.join(import.meta.dirname, '..') },
}
export default config
