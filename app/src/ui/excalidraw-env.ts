// Rulează înaintea Excalidraw. Fonturile vin de la noi, nu de pe internet.
// Workerul lui pentru fonturi nu pornește sub Turbopack: ar încerca, ar scrie o eroare și ar trece oricum pe firul principal.
// Îl ascundem doar cât se încarcă pachetul, ca să ia direct calea a doua. Îl punem la loc în excalidraw.ts.
declare global { interface Window { EXCALIDRAW_ASSET_PATH?: string | string[] } }
window.EXCALIDRAW_ASSET_PATH = '/excalidraw/'
export const worker = window.Worker
Reflect.deleteProperty(window, 'Worker')

// Excalidraw are, pentru fiecare font, și o adresă de rezervă pe esm.sh. O scoatem: aplicația nu cere nimic de la alte servere.
const Font = window.FontFace
window.FontFace = class extends Font {
  constructor(family: string, source: string | BufferSource, more?: FontFaceDescriptors) {
    super(family, typeof source === 'string' ? source.replace(/,?\s*url\(["']?https:\/\/esm\.sh[^)]*\)(\s*format\([^)]*\))?/g, '') : source, more)
  }
}
