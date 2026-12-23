// Ține locul lui `subset-shared.chunk.js` din Excalidraw (vezi `vite.demo.ts`): aceleași nume, fonturile întregi.
const toBase64 = (b: ArrayBuffer) => { let s = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s) }

export const Commands = { Subset: 'SUBSET' }
export const subsetToBinary = async (font: ArrayBuffer) => font
export const subsetToBase64 = async (font: ArrayBuffer) => 'data:font/woff2;base64,' + toBase64(font)
export { toBase64 }
