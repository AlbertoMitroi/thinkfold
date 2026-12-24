import { defineConfig } from 'vite'
/** Comanda `thinkfold`, cu serverul MCP în ea: merge cu `node`, fără node_modules. `desktop` e fereastra nativă, pornită de Electron. */
export default defineConfig({
  publicDir: false,
  ssr: { noExternal: true, external: ['electron'] },
  build: {
    ssr: true, outDir: 'dist', target: 'node22', emptyOutDir: true, minify: false,
    rollupOptions: { input: { thinkfold: 'cli/main.ts', desktop: 'cli/desktop.ts' }, output: { entryFileNames: '[name].mjs', chunkFileNames: '[name]-[hash].mjs' } },
  },
})
