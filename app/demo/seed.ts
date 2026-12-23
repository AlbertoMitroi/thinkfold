// Notițele de probă, în limba paginii. Numele din `[[...]]` trebuie să fie aceleași cu ale fișierelor.
import { FOLDERS } from '../src/core/doc'
import { originals } from '../src/core/names'
import { lang, t } from '../src/core/lang'
import { talkNote } from '../src/core/talks'
import type { Memory } from './disk'
import { curve, trip } from './boards'
import { seedCalendar } from './calendar'

/** Notița cu care începe demo-ul: are planșă în ea, legături și harta mică alături. */
export const start = () => `${FOLDERS.note}/${t('De ce uităm', 'Why we forget')}.md`

const iso = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
const ago = (days: number) => new Date(Date.now() - days * 864e5)

type Dirs = Record<string, Record<string, string>>

const RO: Dirs = {
  '': {
    'Începe aici': '---\npinned: true\n---\nE un demo: dă click pe orice, scrie, șterge. Nimic nu pleacă din pagina asta.\n\n- [ ] Scrie ceva într-o notiță\n- [ ] Leag-o de altă notiță: scrie [[\n- [ ] Desenează pe [[Traseu Japonia.excalidraw|planșa cu traseul]]\n- [ ] Apasă Cmd+K (pe Windows, Ctrl+K) și caută „somn”\n- [ ] Tipărește sau exportă o notiță, din meniul cu trei puncte\n- [ ] Deschide Harta și Surse\n',
    'De ce uităm': 'Uităm cel mai mult **imediat după** ce am învățat ceva. Fiecare [[Repetiție|repetiție]] făcută la timp ne ajută să ținem minte mai mult.\n\n![[Curba uitării.excalidraw]]\n\nContează și [[Somn|somnul]], și cât de atenți am fost de la început: [[Atenție]].\n\n#învățat\n',
    Somn: 'Noaptea, creierul așază ce a învățat ziua. Vezi [[De ce uităm]] și [[Atenție]].\n\n#învățat\n',
    Atenție: 'Ce nu ai observat nu ai ce să ții minte. Un singur lucru odată.\n',
    Repetiție: 'Revii la o idee exact când începi să o uiți. La fel înveți și [[Acorduri la chitară|acordurile]].\n\n#învățat\n',
    'Acorduri la chitară': '- [ ] Trecerea de la Sol la Do, cinci minute\n- [x] Mi minor\n\nMerge doar cu [[Repetiție|repetiție zilnică]].\n',
    'Pâine cu maia': 'Aluatul stă peste noapte la rece, apoi intră în cuptorul încins. Vezi [[Cuptor]].\n\n1. Hrănește maiaua\n2. Amestecă\n3. Lasă peste noapte\n',
    'Drum prin Japonia': 'Primăvara, cu trenul, dintr-un oraș în altul.\n\n![[Traseu Japonia.excalidraw]]\n\n- [ ] Întreabă de abonamentul de tren\n\nVezi [[Kyoto]] și [[Bagaj de mână]].\n\n#călătorii\n',
    'Weekend la munte': 'Mergem cu trenul. Vezi [[Bagaj de mână]].\n\n- [ ] Rezervă cabana\n- [ ] Verifică vremea\n\n#călătorii\n',
  },
  Gătit: { Zacuscă: 'Vinetele se coc întâi. Vezi [[Borcane]] și [[Mirodenii]].', Cozonac: 'Aluatului îi place căldura. Vezi [[Cuptor]] și [[Pâine cu maia]].', 'Supă cremă': 'Dovleac copt, nu fiert. Vezi [[Cuptor]].', Sarmale: 'A doua zi sunt mai bune. Vezi [[Mirodenii]] și [[Meniul săptămânii]].', Cuptor: 'Se încinge înainte, nu cu tava în el.', Mirodenii: 'Scorțișoară, cimbru, boia.', Borcane: 'Se opăresc și se usucă. Vezi [[Zacuscă]].', 'Meniul săptămânii': 'Ce gătim și ce rămâne. Vezi [[Supă cremă]] și [[Sarmale]].\n\n| Ziua | Ce gătim |\n| --- | --- |\n| Luni | Supă cremă |\n| Joi | Sarmale |\n\n- [ ] Cumpărături sâmbătă\n\n#gătit' },
  Călătorii: { Kyoto: 'Temple dimineața devreme. Vezi [[Drum prin Japonia]] și [[Trenuri]].', Osaka: 'Seara, pe jos. Vezi [[Kyoto]] și [[Trenuri]].', 'Bagaj de mână': 'Puțin și ușor. Vezi [[Weekend la munte]].', Trenuri: 'Loc la geam. Vezi [[Drum prin Japonia]].' },
  Învățat: { Cartonașe: 'Întrebarea pe o parte, răspunsul pe cealaltă. Vezi [[Repetiție]].', 'Palatul memoriei': 'Pui lucrurile într-un loc pe care îl știi. Vezi [[Atenție]] și [[De ce uităm]].', Concentrare: 'Un singur lucru odată. Vezi [[Atenție]] și [[Pauze]].', Pauze: 'Mersul pe jos ajută. Vezi [[Somn]].' },
  Wiki: { Chirie: 'Se plătește până în a cincea zi a lunii (p. 1). Vezi [[Garanție]].\n\n## Surse\n\n- [[Contract de chirie.pdf]]', Garanție: 'Se întoarce la mutare, dacă nu e nimic stricat (p. 2). Vezi [[Chirie]].\n\n## Surse\n\n- [[Contract de chirie.pdf]]', 'Revizia centralei': 'O dată pe an, cu un specialist autorizat (p. 4). Vezi [[Presiunea apei]].\n\n## Surse\n\n- [[Manual centrală.pdf]]', 'Presiunea apei': 'Se citește pe manometru, la rece (p. 2). Vezi [[Revizia centralei]].\n\n## Surse\n\n- [[Manual centrală.pdf]]', 'Cine repară': 'Proprietarul, în afară de ce se strică din vina chiriașului (p. 2). Vezi [[Chirie]] și [[Revizia centralei]].\n\n## Surse\n\n- [[Contract de chirie.pdf]]\n- [[Manual centrală.pdf]]' },
}

const EN: Dirs = {
  '': {
    'Start here': '---\npinned: true\n---\nThis is a demo: click anything, write, delete. Nothing leaves this page.\n\n- [ ] Write something in a note\n- [ ] Link it to another note: type [[\n- [ ] Draw on the [[Japan route.excalidraw|route board]]\n- [ ] Press Cmd+K (Ctrl+K on Windows) and search for "sleep"\n- [ ] Print or export a note from the three-dot menu\n- [ ] Open the Map and Sources\n',
    'Why we forget': 'We forget the most **right after** learning something. Each [[Repetition|review]] done in time helps us keep more of it.\n\n![[Forgetting curve.excalidraw]]\n\n[[Sleep]] matters too, and how closely we paid attention in the first place: [[Attention]].\n\n#learning\n',
    Sleep: 'At night the brain sorts what it learned during the day. See [[Why we forget]] and [[Attention]].\n\n#learning\n',
    Attention: 'You can’t remember what you never noticed. One thing at a time.\n',
    Repetition: 'Come back to an idea just as you start to forget it. You learn [[Guitar chords|chords]] the same way.\n\n#learning\n',
    'Guitar chords': '- [ ] Switching from G to C, five minutes\n- [x] E minor\n\nIt only works with [[Repetition|daily practice]].\n',
    'Sourdough bread': 'The dough rests overnight in the cold, then goes into a hot oven. See [[Oven]].\n\n1. Feed the starter\n2. Mix\n3. Leave overnight\n',
    'Trip through Japan': 'In spring, by train, from one city to the next.\n\n![[Japan route.excalidraw]]\n\n- [ ] Ask about the rail pass\n\nSee [[Kyoto]] and [[Carry-on bag]].\n\n#travel\n',
    'Mountain weekend': 'We go by train. See [[Carry-on bag]].\n\n- [ ] Book the cabin\n- [ ] Check the weather\n\n#travel\n',
  },
  Cooking: { 'Roasted pepper spread': 'Roast the eggplant first. See [[Jars]] and [[Spices]].', 'Sweet bread': 'The dough likes warmth. See [[Oven]] and [[Sourdough bread]].', 'Cream soup': 'Roasted pumpkin, not boiled. See [[Oven]].', 'Stuffed cabbage': 'Better the next day. See [[Spices]] and [[Weekly menu]].', Oven: 'Preheat it before the tray goes in.', Spices: 'Cinnamon, thyme, paprika.', Jars: 'Scald them and let them dry. See [[Roasted pepper spread]].', 'Weekly menu': 'What we cook and what is left over. See [[Cream soup]] and [[Stuffed cabbage]].\n\n| Day | Dinner |\n| --- | --- |\n| Monday | Cream soup |\n| Thursday | Stuffed cabbage |\n\n- [ ] Shopping on Saturday\n\n#cooking' },
  Travel: { Kyoto: 'Temples early in the morning. See [[Trip through Japan]] and [[Trains]].', Osaka: 'Evenings, on foot. See [[Kyoto]] and [[Trains]].', 'Carry-on bag': 'Small and light. See [[Mountain weekend]].', Trains: 'A window seat. See [[Trip through Japan]].' },
  Learning: { Flashcards: 'Question on one side, answer on the other. See [[Repetition]].', 'Memory palace': 'Put things in a place you know. See [[Attention]] and [[Why we forget]].', Focus: 'One thing at a time. See [[Attention]] and [[Breaks]].', Breaks: 'A walk helps. See [[Sleep]].' },
  Wiki: { Rent: 'Paid by the fifth day of the month (p. 1). See [[Deposit]].\n\n## Sources\n\n- [[Lease.pdf]]', Deposit: 'Returned when you move out, if nothing is damaged (p. 2). See [[Rent]].\n\n## Sources\n\n- [[Lease.pdf]]', 'Boiler service': 'Once a year, by a certified technician (p. 4). See [[Water pressure]].\n\n## Sources\n\n- [[Boiler manual.pdf]]', 'Water pressure': 'Read it on the gauge while cold (p. 2). See [[Boiler service]].\n\n## Sources\n\n- [[Boiler manual.pdf]]', 'Who repairs': 'The landlord, except for damage caused by the tenant (p. 2). See [[Rent]] and [[Boiler service]].\n\n## Sources\n\n- [[Lease.pdf]]\n- [[Boiler manual.pdf]]' },
}

/** [nume, pagini din original, text]. Cel fără pagini de wiki e de încercat cu „Fă wiki-ul”. */
const papers = (): [string, number, string][] => lang() === 'en' ? [
  ['Lease.pdf', 2, 'Rent is paid by the fifth day of each month.\n\nThe deposit is returned when the tenant moves out, if nothing is damaged.\n\nRepairs are paid by the landlord, except for damage caused by the tenant.'],
  ['Boiler manual.pdf', 4, 'The boiler is serviced once a year, by a certified technician.\n\nWater pressure is read on the gauge while the system is cold.'],
  ['Guitar course.docx', 0, 'Open chords are learned first: E minor, C, G and D.\n\nKeep the right hand moving while the left hand changes the chord.\n\nPractice ten minutes every day. It beats one long session a week.'],
] : [
  ['Contract de chirie.pdf', 2, 'Chiria se plătește până în a cincea zi a fiecărei luni.\n\nGaranția se întoarce la mutare, dacă nu e nimic stricat.\n\nReparațiile le plătește proprietarul, în afară de ce se strică din vina chiriașului.'],
  ['Manual centrală.pdf', 4, 'Revizia centralei se face o dată pe an, de un specialist autorizat.\n\nPresiunea apei se citește pe manometru, cu instalația rece.'],
  ['Curs de chitară.docx', 0, 'Întâi se învață acordurile deschise: Mi minor, Do, Sol și Re.\n\nMâna dreaptă nu se oprește cât timp mâna stângă schimbă acordul.\n\nExersează zece minute în fiecare zi. E mai bine decât o oră lungă pe săptămână.'],
]

/** Paginile pregătite pentru trecerea jucată, după numele sursei. */
export const prepared = (): Record<string, { name: string; text: string }[]> => lang() === 'en' ? {
  'Guitar course.docx': [
    { name: 'Open chords', text: 'The first ones to learn: E minor, C, G and D. See [[Right hand]] and [[Daily practice]].' },
    { name: 'Right hand', text: 'It keeps moving while the left hand changes the chord. See [[Open chords]].' },
    { name: 'Daily practice', text: 'Ten minutes every day beats one long session a week. See [[Repetition]] and [[Guitar chords]].' },
  ],
} : {
  'Curs de chitară.docx': [
    { name: 'Acorduri deschise', text: 'Primele de învățat: Mi minor, Do, Sol și Re. Vezi [[Mâna dreaptă]] și [[Exercițiul zilnic]].' },
    { name: 'Mâna dreaptă', text: 'Nu se oprește cât timp mâna stângă schimbă acordul. Vezi [[Acorduri deschise]].' },
    { name: 'Exercițiul zilnic', text: 'Zece minute în fiecare zi fac mai mult decât o oră lungă pe săptămână. Vezi [[Repetiție]] și [[Acorduri la chitară]].' },
  ],
}

export function seed(disk: Memory) {
  seedCalendar(disk)
  const en = lang() === 'en'
  let hours = 30
  for (const [dir, notes] of Object.entries(en ? EN : RO))
    for (const [name, text] of Object.entries(notes)) {
      // Cele din rădăcină sunt cele mai noi, deci ele apar la „Continuă gândul”.
      disk.put(`${FOLDERS.note}/${dir ? dir + '/' : ''}${name}.md`, text.trimEnd() + '\n', Date.now() - (hours += dir ? 9 : 2) * 36e5)
    }
  disk.put(start(), (en ? EN : RO)[''][en ? 'Why we forget' : 'De ce uităm'], Date.now() - 36e5)
  disk.put(`${FOLDERS.board}/${en ? 'Forgetting curve' : 'Curba uitării'}.excalidraw`, curve(), Date.now() - 40 * 36e5)
  disk.put(`${FOLDERS.board}/${en ? 'Japan route' : 'Traseu Japonia'}.excalidraw`, trip(), Date.now() - 20 * 36e5)

  for (const [name, pages, text] of papers()) {
    const mtime = ago(pages ? 2 : 0.2).getTime()
    disk.put(`${FOLDERS.source}/${name}.md`, `---\ndocument: ${JSON.stringify(name)}\nadded: ${iso(ago(pages ? 6 : 0))}\n${pages ? `pages: ${pages}\n` : ''}---\n\n${text}\n`, mtime)
    disk.put(originals() + name, text + '\n', mtime)
  }

  const days: [number, string][] = en ? [
    [0, '- 08:40 Ask about the rail pass\n- 13:15 Dough rises better next to the radiator\n- 19:02 [[Repetition]]: try from memory first, only then read\n\n- [ ] Buy whole wheat flour\n'],
    [1, '- 09:10 Two chords a day are enough, if it’s every day\n'], [3, '- 18:30 The new route goes through Kyoto. See [[Trip through Japan]]\n'], [4, '- 21:05 When I sleep badly I forget faster. See [[Sleep]]\n'], [9, '- 07:55 A small sketch beats three paragraphs\n'],
  ] : [
    [0, '- 08:40 Întreabă de abonamentul de tren\n- 13:15 Aluatul crește mai bine lângă calorifer\n- 19:02 [[Repetiție]]: încearcă întâi din memorie, abia apoi citește\n\n- [ ] Cumpără făină integrală\n'],
    [1, '- 09:10 Două acorduri pe zi ajung, dacă sunt zilnice\n'], [3, '- 18:30 Traseul nou trece prin Kyoto. Vezi [[Drum prin Japonia]]\n'], [4, '- 21:05 Când dorm prost, uit mai repede. Vezi [[Somn]]\n'], [9, '- 07:55 O schiță mică bate trei paragrafe\n'],
  ]
  for (const [back, text] of days) disk.put(`${FOLDERS.day}/${iso(ago(back))}.md`, text, ago(back).getTime() - 2 * 36e5)

  const said = (back: number, source: 'claude-code' | 'chatgpt', project: string, title: string, ask: string, reply: string) => {
    const at = ago(back).toISOString()
    const c = talkNote({ id: 'demo-' + back, source, project, title, turns: [{ who: 'eu', text: ask, at }, { who: 'ai', text: reply, at }] })
    disk.put(`${FOLDERS.talk}/${c.name}.md`, c.text, c.at)
  }
  if (en) {
    said(5, 'claude-code', 'garden', 'When do I prune the vine', 'When do I prune the vine?', 'At the end of winter, before the buds open. Keep a few strong canes.')
    said(8, 'chatgpt', '', 'Packing for the mountains', 'What should I pack for two days in the mountains?', 'Layers, a rain jacket, water and something to eat. See what you already have first.')
  } else {
    said(5, 'claude-code', 'grădină', 'Când tai via', 'Când tai via?', 'La final de iarnă, înainte să pornească mugurii. Păstrează câteva coarde puternice.')
    said(8, 'chatgpt', '', 'Ce iau la munte', 'Ce pun în rucsac pentru două zile la munte?', 'Haine în straturi, o geacă de ploaie, apă și ceva de mâncare. Vezi întâi ce ai deja.')
  }
}
