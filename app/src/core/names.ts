// Numele de pe disc: foldere și câmpuri din antet. Sunt în engleză oricare ar fi limba interfeței, ca un folder să se poată muta oriunde.
// Folderele făcute înainte de prima versiune publică au nume românești. Merg mai departe așa: nu redenumim nimic fără om.
const EN = { note: 'Notes', board: 'Boards', day: 'Days', file: 'Files', talk: 'Chats', source: 'Sources', calendar: 'Calendar' }
export type Place = keyof typeof EN
const RO: Record<Place, string> = { note: 'Notițe', board: 'Planșe', day: 'Zile', file: 'Fișiere', talk: 'Conversații', source: 'Surse', calendar: 'Calendar' } // ro
const PLACES = Object.keys(EN) as Place[]

// Ca la limbă: pe server stă pe `globalThis`, iar în browser e scris de server pe <html>.
const g = globalThis as typeof globalThis & { __thinkfoldOld?: boolean }
export const isOld = () => g.__thinkfoldOld ?? (typeof document !== 'undefined' && (g.__thinkfoldOld = document.documentElement.dataset.names === 'ro'))
/** Alege numele după ce se găsește în rădăcina folderului de notițe. Câștigă felul cu mai multe foldere, ca un dosar rătăcit să nu schimbe nimic. */
export function settle(found: string[]) {
  const has = new Set(found.map((f) => f.normalize('NFC')))
  const count = (names: Record<Place, string>) => PLACES.filter((p) => EN[p] !== RO[p] && has.has(names[p])).length
  g.__thinkfoldOld = count(RO) > count(EN)
}

export const FOLDERS = Object.defineProperties({}, Object.fromEntries(PLACES.map((p) => [p, { enumerable: true, get: () => (isOld() ? RO : EN)[p] }]))) as Readonly<Record<Place, string>>
/** Aici stau documentele așa cum le-a adus omul. Textul lor e un folder mai sus. */
export const originals = () => `${FOLDERS.source}/${isOld() ? 'Originale' : 'Originals'}/`
/** Numele unui loc în amândouă felurile, pentru o copie adusă din alt folder Thinkfold. */
export const bothNames = (p: Place) => [EN[p], RO[p]]
/** Calea, cu primul folder scris ca aici: `Fișiere/a.png` devine `Files/a.png`, sau invers. */
export const local = (path: string) => {
  const [top, ...rest] = path.split('/')
  const p = rest.length ? PLACES.find((x) => bothNames(x).includes(top)) : undefined
  return p ? [FOLDERS[p], ...rest].join('/') : path
}

/** Câmpurile din antet pe care le scriem noi, cu numele lor vechi. Se scrie numai cel nou; se citesc amândouă. */
export const WAS: Record<string, string> = {
  pinned: 'fixat', added: 'adus', pages: 'pagini', source: 'sursa', project: 'proiect', from: 'de_la', to: 'pana_la', fingerprint: 'amprenta', // ro
  kind: 'fel', day: 'zi', repeat: 'repeta', until: 'pana', logo: 'sigla', amount: 'suma', currency: 'moneda', paid: 'platit', since: 'urmarit', // ro
}
export const field = (front: Record<string, unknown>, name: string) => front[name] ?? front[WAS[name]]
