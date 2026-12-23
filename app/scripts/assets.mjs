// Fonturile Excalidraw sunt servite local, ca aplicația să meargă fără internet.
// Xiaolai (chineză, 12 MB) rămâne pe dinafară.
import { cp, mkdir, readdir } from 'node:fs/promises'
const from = 'node_modules/@excalidraw/excalidraw/dist/prod/fonts'
await mkdir('public/excalidraw/fonts', { recursive: true })
for (const d of await readdir(from)) if (d !== 'Xiaolai') await cp(`${from}/${d}`, `public/excalidraw/fonts/${d}`, { recursive: true })
