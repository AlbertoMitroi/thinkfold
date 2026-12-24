// Câteva intrări de probă în calendar, puse față de ziua de azi ca foaia să arate mereu vie. Fără sume.
import { addDays, addMonths, entryNote } from '../src/core/calendar'
import { FOLDERS, today } from '../src/core/doc'
import { t } from '../src/core/lang'
import type { Memory } from './disk'

type Seed = [name: string, kind: 'subscription' | 'payment' | 'birthday' | 'event', from: number, repeat: 'monthly' | 'yearly' | '', link?: string]

const seeds = (): Seed[] => [
  ['Netflix', 'subscription', -9, 'monthly'],
  ['Spotify', 'subscription', 3, 'monthly'],
  ['iCloud+', 'subscription', 3, 'monthly'],
  [t('Plata chiriei', 'Rent payment'), 'payment', -3, 'monthly', t('Chirie', 'Rent')],
  ['Duolingo', 'subscription', -15, 'yearly'],
  [t('Sala', 'Gym'), 'subscription', 8, 'monthly'],
  [t('Ziua Anei', 'Ana’s birthday'), 'birthday', 5, 'yearly'],
  [t('Concert', 'Concert'), 'event', 12, ''],
  [t('Zbor spre Japonia', 'Flight to Japan'), 'event', 20, '', t('Drum prin Japonia', 'Trip through Japan')],
]

/** Un nume din traducere, fără semnele pe care un fișier nu le poate avea, ca în `seed.ts`. */
const safe = (name: string) => name.replace(/[\\/:*?"<>|#^[\]]/g, ' ').trim()

export function seedCalendar(disk: Memory) {
  const now = today()
  // Abonamentele au început acum câteva luni și sunt bifate la zi; chiria din urmă a rămas nebifată.
  for (const [name, kind, offset, repeat, link] of seeds()) {
    const next = addDays(now, offset)
    const day = repeat === 'monthly' ? addMonths(next, -3) : repeat === 'yearly' ? addMonths(next, -24) : next
    const pays = kind === 'subscription' || kind === 'payment'
    const paid = pays ? [0, 1, 2, 3, 24].map((n) => addMonths(day, n)).filter((d) => d < now && !(kind === 'payment' && d >= addDays(now, -20))) : []
    const front = { kind, day, repeat: repeat || null, since: pays ? addMonths(now, -1) : null, paid: paid.length ? paid : null }
    disk.put(`${FOLDERS.calendar}/${safe(name)}.md`, entryNote(front) + (link ? `\n[[${safe(link)}]]\n` : ''), Date.now() - 60 * 864e5)
  }
}
