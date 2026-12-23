// Câteva intrări de probă în calendar, puse față de ziua de azi ca foaia să arate mereu vie. Fără sume.
import { addDays, addMonths, entryNote } from '../src/core/calendar'
import { FOLDERS, today } from '../src/core/doc'
import { lang } from '../src/core/lang'
import type { Memory } from './disk'

type Seed = [name: [ro: string, en: string], kind: 'subscription' | 'payment' | 'birthday' | 'event', from: number, repeat: 'monthly' | 'yearly' | '', link?: [ro: string, en: string]]

const SEEDS: Seed[] = [
  [['Netflix', 'Netflix'], 'subscription', -9, 'monthly'],
  [['Spotify', 'Spotify'], 'subscription', 3, 'monthly'],
  [['iCloud+', 'iCloud+'], 'subscription', 3, 'monthly'],
  [['Plata chiriei', 'Rent payment'], 'payment', -3, 'monthly', ['Chirie', 'Rent']],
  [['Duolingo', 'Duolingo'], 'subscription', -15, 'yearly'],
  [['Sala', 'Gym'], 'subscription', 8, 'monthly'],
  [['Ziua Anei', 'Ana’s birthday'], 'birthday', 5, 'yearly'],
  [['Concert', 'Concert'], 'event', 12, ''],
  [['Zbor spre Japonia', 'Flight to Japan'], 'event', 20, '', ['Drum prin Japonia', 'Trip through Japan']],
]

export function seedCalendar(disk: Memory) {
  const l = lang() === 'en' ? 1 : 0
  const now = today()
  // Abonamentele au început acum câteva luni și sunt bifate la zi; chiria din urmă a rămas nebifată.
  for (const [name, kind, offset, repeat, link] of SEEDS) {
    const next = addDays(now, offset)
    const day = repeat === 'monthly' ? addMonths(next, -3) : repeat === 'yearly' ? addMonths(next, -24) : next
    const pays = kind === 'subscription' || kind === 'payment'
    const paid = pays ? [0, 1, 2, 3, 24].map((n) => addMonths(day, n)).filter((d) => d < now && !(kind === 'payment' && d >= addDays(now, -20))) : []
    const front = { kind, day, repeat: repeat || null, since: pays ? addMonths(now, -1) : null, paid: paid.length ? paid : null }
    disk.put(`${FOLDERS.calendar}/${name[l]}.md`, entryNote(front) + (link ? `\n[[${link[l]}]]\n` : ''), Date.now() - 60 * 864e5)
  }
}
