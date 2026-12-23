import { defineConfig } from 'vite'
/** Comanda `thinkfold`, cu serverul MCP în ea: merge cu `node`, fără node_modules. */
export default defineConfig({
  publicDir: false,
  ssr: { noExternal: true },
  build: {
    ssr: true, outDir: 'dist', target: 'node22', emptyOutDir: true, minify: false,
    rollupOptions: { input: { thinkfold: 'cli/main.ts' }, output: { entryFileNames: '[name].mjs', chunkFileNames: '[name]-[hash].mjs' } },
  },
})
