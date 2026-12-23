// Câteva intrări de probă în calendar, puse față de ziua de azi ca foaia să arate mereu vie. Fără sume.
import { addDays, addMonths, entryNote } from '../src/core/calendar'
import { FOLDERS, today } from '../src/core/doc'
import { lang } from '../src/core/lang'
import type { Memory } from './disk'

type Seed = [name: [ro: string, en: string], kind: 'abonament' | 'plata' | 'nastere' | 'eveniment', from: number, repeat: 'lunar' | 'anual' | '', link?: [ro: string, en: string]]

const SEEDS: Seed[] = [
  [['Netflix', 'Netflix'], 'abonament', -9, 'lunar'],
  [['Spotify', 'Spotify'], 'abonament', 3, 'lunar'],
  [['iCloud+', 'iCloud+'], 'abonament', 3, 'lunar'],
  [['Plata chiriei', 'Rent payment'], 'plata', -3, 'lunar', ['Chirie', 'Rent']],
  [['Duolingo', 'Duolingo'], 'abonament', -15, 'anual'],
  [['Sala', 'Gym'], 'abonament', 8, 'lunar'],
  [['Ziua Anei', 'Ana’s birthday'], 'nastere', 5, 'anual'],
  [['Concert', 'Concert'], 'eveniment', 12, ''],
  [['Zbor spre Japonia', 'Flight to Japan'], 'eveniment', 20, '', ['Drum prin Japonia', 'Trip through Japan']],
]

export function seedCalendar(disk: Memory) {
  const l = lang() === 'en' ? 1 : 0
  const now = today()
  // Abonamentele au început acum câteva luni și sunt bifate la zi; chiria din urmă a rămas nebifată.
  for (const [name, kind, offset, repeat, link] of SEEDS) {
    const next = addDays(now, offset)
    const day = repeat === 'lunar' ? addMonths(next, -3) : repeat === 'anual' ? addMonths(next, -24) : next
    const pays = kind === 'abonament' || kind === 'plata'
    const paid = pays ? [0, 1, 2, 3, 24].map((n) => addMonths(day, n)).filter((d) => d < now && !(kind === 'plata' && d >= addDays(now, -20))) : []
    const front = { fel: kind, zi: day, repeta: repeat || null, urmarit: pays ? addMonths(now, -1) : null, platit: paid.length ? paid : null }
    disk.put(`${FOLDERS.calendar}/${name[l]}.md`, entryNote(front) + (link ? `\n[[${link[l]}]]\n` : ''), Date.now() - 60 * 864e5)
  }
}
