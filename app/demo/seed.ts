// Notițele de probă, în limba paginii.
import { FOLDERS } from '../src/core/doc'
import { originals } from '../src/core/names'
import { lang, pick, render, t } from '../src/core/lang'
import { word } from '../src/core/words'
import { talkNote } from '../src/core/talks'
import type { Memory } from './disk'
import { curve, trip } from './boards'
import { seedCalendar } from './calendar'

/** Un nume de notiță din traducere, fără semnele pe care un fișier nu le poate avea. */
const safe = (name: string) => name.replace(/[\\/:*?"<>|#^[\]]/g, ' ').trim()
/** Legăturile din text, duse la numele traduse. */
const linked = (text: string) => text.replace(/\[\[([^\]|#\n]+?)(\.excalidraw)?(?=[\]|#])/g, (_, name: string, ext = '') => `[[${safe(render(lang(), name))}${ext}`)
const here = () => pick(lang())(TEXT.ro, TEXT.en)

/** Notița cu care începe demo-ul: are planșă în ea, legături și harta mică alături. */
export const start = () => `${FOLDERS.note}/${safe(t('De ce uităm', 'Why we forget'))}.md`

const iso = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
const ago = (days: number) => new Date(Date.now() - days * 864e5)

/** [nume, text, sursa paginii de wiki, dacă e una] */
type Dirs = [dir: string, notes: [name: string, text: string, ...from: string[]][]][]
/** [nume, pagini din original, text]. Cel fără pagini de wiki e de încercat cu „Fă wiki-ul”. */
type Paper = [name: string, pages: number, text: string]
type Prepared = [source: string, pages: { name: string; text: string }[]][]
type Day = [back: number, text: string]
type Talk = { back: number; from: 'claude-code' | 'chatgpt'; project: string; title: string; ask: string; reply: string }

// Numele din `[[...]]` sunt cele de mai jos, și în traduceri: `linked` le duce la numele traduse.
export const TEXT = {
  ro: {
    boards: ['Curba uitării', 'Traseu Japonia'],
    quick: 'De încercat: aluatul lângă calorifer',
    dirs: [
      ['', [
        ['Începe aici', 'E un demo: dă click pe orice, scrie, șterge. Nimic nu pleacă din pagina asta.\n\n- [ ] Scrie ceva într-o notiță\n- [ ] Leag-o de altă notiță: scrie [[\n- [ ] Desenează pe [[Traseu Japonia.excalidraw|planșa cu traseul]]\n- [ ] Apasă Cmd+K (pe Windows, Ctrl+K) și caută „somn”\n- [ ] Tipărește sau exportă o notiță, din meniul cu trei puncte\n- [ ] Deschide Harta și Surse\n'],
        ['De ce uităm', 'Uităm cel mai mult **imediat după** ce am învățat ceva. Fiecare [[Repetiție|repetiție]] făcută la timp ne ajută să ținem minte mai mult.\n\n![[Curba uitării.excalidraw]]\n\nContează și [[Somn|somnul]], și cât de atenți am fost de la început: [[Atenție]].\n\n#învățat\n'],
        ['Somn', 'Noaptea, creierul așază ce a învățat ziua. Vezi [[De ce uităm]] și [[Atenție]].\n\n#învățat\n'],
        ['Atenție', 'Ce nu ai observat nu ai ce să ții minte. Un singur lucru odată.\n'],
        ['Repetiție', 'Revii la o idee exact când începi să o uiți. La fel înveți și [[Acorduri la chitară|acordurile]].\n\n#învățat\n'],
        ['Acorduri la chitară', '- [ ] Trecerea de la Sol la Do, cinci minute\n- [x] Mi minor\n\nMerge doar cu [[Repetiție|repetiție zilnică]].\n'],
        ['Pâine cu maia', 'Aluatul stă peste noapte la rece, apoi intră în cuptorul încins. Vezi [[Cuptor]].\n\n1. Hrănește maiaua\n2. Amestecă\n3. Lasă peste noapte\n'],
        ['Drum prin Japonia', 'Primăvara, cu trenul, dintr-un oraș în altul.\n\n![[Traseu Japonia.excalidraw]]\n\n- [ ] Întreabă de abonamentul de tren\n\nVezi [[Kyoto]] și [[Bagaj de mână]].\n\n#călătorii\n'],
        ['Weekend la munte', 'Mergem cu trenul. Vezi [[Bagaj de mână]].\n\n- [ ] Rezervă cabana\n- [ ] Verifică vremea\n\n#călătorii\n'],
      ]],
      ['Gătit', [
        ['Zacuscă', 'Vinetele se coc întâi. Vezi [[Borcane]] și [[Mirodenii]].'],
        ['Cozonac', 'Aluatului îi place căldura. Vezi [[Cuptor]] și [[Pâine cu maia]].'],
        ['Supă cremă', 'Dovleac copt, nu fiert. Vezi [[Cuptor]].'],
        ['Sarmale', 'A doua zi sunt mai bune. Vezi [[Mirodenii]] și [[Meniul săptămânii]].'],
        ['Cuptor', 'Se încinge înainte, nu cu tava în el.'],
        ['Mirodenii', 'Scorțișoară, cimbru, boia.'],
        ['Borcane', 'Se opăresc și se usucă. Vezi [[Zacuscă]].'],
        ['Meniul săptămânii', 'Ce gătim și ce rămâne. Vezi [[Supă cremă]] și [[Sarmale]].\n\n| Ziua | Ce gătim |\n| --- | --- |\n| Luni | Supă cremă |\n| Joi | Sarmale |\n\n- [ ] Cumpărături sâmbătă\n\n#gătit'],
      ]],
      ['Călătorii', [
        ['Kyoto', 'Temple dimineața devreme. Vezi [[Drum prin Japonia]] și [[Trenuri]].'],
        ['Osaka', 'Seara, pe jos. Vezi [[Kyoto]] și [[Trenuri]].'],
        ['Bagaj de mână', 'Puțin și ușor. Vezi [[Weekend la munte]].'],
        ['Trenuri', 'Loc la geam. Vezi [[Drum prin Japonia]].'],
      ]],
      ['Învățat', [
        ['Cartonașe', 'Întrebarea pe o parte, răspunsul pe cealaltă. Vezi [[Repetiție]].'],
        ['Palatul memoriei', 'Pui lucrurile într-un loc pe care îl știi. Vezi [[Atenție]] și [[De ce uităm]].'],
        ['Concentrare', 'Un singur lucru odată. Vezi [[Atenție]] și [[Pauze]].'],
        ['Pauze', 'Mersul pe jos ajută. Vezi [[Somn]].'],
      ]],
      ['Wiki', [
        ['Chirie', 'Se plătește până în a cincea zi a lunii (p. 1). Vezi [[Garanție]].', 'Contract de chirie.pdf'],
        ['Garanție', 'Se întoarce la mutare, dacă nu e nimic stricat (p. 2). Vezi [[Chirie]].', 'Contract de chirie.pdf'],
        ['Revizia centralei', 'O dată pe an, cu un specialist autorizat (p. 4). Vezi [[Presiunea apei]].', 'Manual centrală.pdf'],
        ['Presiunea apei', 'Se citește pe manometru, la rece (p. 2). Vezi [[Revizia centralei]].', 'Manual centrală.pdf'],
        ['Cine repară', 'Proprietarul, în afară de ce se strică din vina chiriașului (p. 2). Vezi [[Chirie]] și [[Revizia centralei]].', 'Contract de chirie.pdf', 'Manual centrală.pdf'],
      ]],
    ] as Dirs,
    papers: [
      ['Contract de chirie.pdf', 2, 'Chiria se plătește până în a cincea zi a fiecărei luni.\n\nGaranția se întoarce la mutare, dacă nu e nimic stricat.\n\nReparațiile le plătește proprietarul, în afară de ce se strică din vina chiriașului.'],
      ['Manual centrală.pdf', 4, 'Revizia centralei se face o dată pe an, de un specialist autorizat.\n\nPresiunea apei se citește pe manometru, cu instalația rece.'],
      ['Curs de chitară.docx', 0, 'Întâi se învață acordurile deschise: Mi minor, Do, Sol și Re.\n\nMâna dreaptă nu se oprește cât timp mâna stângă schimbă acordul.\n\nExersează zece minute în fiecare zi. E mai bine decât o oră lungă pe săptămână.'],
    ] as Paper[],
    prepared: [
      ['Curs de chitară.docx', [
        { name: 'Acorduri deschise', text: 'Primele de învățat: Mi minor, Do, Sol și Re. Vezi [[Mâna dreaptă]] și [[Exercițiul zilnic]].' },
        { name: 'Mâna dreaptă', text: 'Nu se oprește cât timp mâna stângă schimbă acordul. Vezi [[Acorduri deschise]].' },
        { name: 'Exercițiul zilnic', text: 'Zece minute în fiecare zi fac mai mult decât o oră lungă pe săptămână. Vezi [[Repetiție]] și [[Acorduri la chitară]].' },
      ]],
    ] as Prepared,
    days: [
      [0, '- 08:40 Întreabă de abonamentul de tren\n- 13:15 Aluatul crește mai bine lângă calorifer\n- 19:02 [[Repetiție]]: încearcă întâi din memorie, abia apoi citește\n\n- [ ] Cumpără făină integrală\n'],
      [1, '- 09:10 Două acorduri pe zi ajung, dacă sunt zilnice\n'], [3, '- 18:30 Traseul nou trece prin Kyoto. Vezi [[Drum prin Japonia]]\n'], [4, '- 21:05 Când dorm prost, uit mai repede. Vezi [[Somn]]\n'], [9, '- 07:55 O schiță mică bate trei paragrafe\n'],
    ] as Day[],
    talks: [
      { back: 5, from: 'claude-code', project: 'grădină', title: 'Când tai via', ask: 'Când tai via?', reply: 'La final de iarnă, înainte să pornească mugurii. Păstrează câteva coarde puternice.' },
      { back: 8, from: 'chatgpt', project: '', title: 'Ce iau la munte', ask: 'Ce pun în rucsac pentru două zile la munte?', reply: 'Haine în straturi, o geacă de ploaie, apă și ceva de mâncare. Vezi întâi ce ai deja.' },
    ] as Talk[],
  },
  en: {
    boards: ['Forgetting curve', 'Japan route'],
    /** Scrisă în poza cu notarea rapidă, din `scripts/captura.mjs`. */
    quick: 'To try: dough next to the radiator',
    dirs: [
      ['', [
        ['Start here', 'This is a demo: click anything, write, delete. Nothing leaves this page.\n\n- [ ] Write something in a note\n- [ ] Link it to another note: type [[\n- [ ] Draw on the [[Japan route.excalidraw|route board]]\n- [ ] Press Cmd+K (Ctrl+K on Windows) and search for "sleep"\n- [ ] Print or export a note from the three-dot menu\n- [ ] Open the Map and Sources\n'],
        ['Why we forget', 'We forget the most **right after** learning something. Each [[Repetition|review]] done in time helps us keep more of it.\n\n![[Forgetting curve.excalidraw]]\n\n[[Sleep]] matters too, and how closely we paid attention in the first place: [[Attention]].\n\n#learning\n'],
        ['Sleep', 'At night the brain sorts what it learned during the day. See [[Why we forget]] and [[Attention]].\n\n#learning\n'],
        ['Attention', 'You can’t remember what you never noticed. One thing at a time.\n'],
        ['Repetition', 'Come back to an idea just as you start to forget it. You learn [[Guitar chords|chords]] the same way.\n\n#learning\n'],
        ['Guitar chords', '- [ ] Switching from G to C, five minutes\n- [x] E minor\n\nIt only works with [[Repetition|daily practice]].\n'],
        ['Sourdough bread', 'The dough rests overnight in the cold, then goes into a hot oven. See [[Oven]].\n\n1. Feed the starter\n2. Mix\n3. Leave overnight\n'],
        ['Trip through Japan', 'In spring, by train, from one city to the next.\n\n![[Japan route.excalidraw]]\n\n- [ ] Ask about the rail pass\n\nSee [[Kyoto]] and [[Carry-on bag]].\n\n#travel\n'],
        ['Mountain weekend', 'We go by train. See [[Carry-on bag]].\n\n- [ ] Book the cabin\n- [ ] Check the weather\n\n#travel\n'],
      ]],
      ['Cooking', [
        ['Roasted pepper spread', 'Roast the eggplant first. See [[Jars]] and [[Spices]].'],
        ['Sweet bread', 'The dough likes warmth. See [[Oven]] and [[Sourdough bread]].'],
        ['Cream soup', 'Roasted pumpkin, not boiled. See [[Oven]].'],
        ['Stuffed cabbage', 'Better the next day. See [[Spices]] and [[Weekly menu]].'],
        ['Oven', 'Preheat it before the tray goes in.'],
        ['Spices', 'Cinnamon, thyme, paprika.'],
        ['Jars', 'Scald them and let them dry. See [[Roasted pepper spread]].'],
        ['Weekly menu', 'What we cook and what is left over. See [[Cream soup]] and [[Stuffed cabbage]].\n\n| Day | Dinner |\n| --- | --- |\n| Monday | Cream soup |\n| Thursday | Stuffed cabbage |\n\n- [ ] Shopping on Saturday\n\n#cooking'],
      ]],
      ['Travel', [
        ['Kyoto', 'Temples early in the morning. See [[Trip through Japan]] and [[Trains]].'],
        ['Osaka', 'Evenings, on foot. See [[Kyoto]] and [[Trains]].'],
        ['Carry-on bag', 'Small and light. See [[Mountain weekend]].'],
        ['Trains', 'A window seat. See [[Trip through Japan]].'],
      ]],
      ['Learning', [
        ['Flashcards', 'Question on one side, answer on the other. See [[Repetition]].'],
        ['Memory palace', 'Put things in a place you know. See [[Attention]] and [[Why we forget]].'],
        ['Focus', 'One thing at a time. See [[Attention]] and [[Breaks]].'],
        ['Breaks', 'A walk helps. See [[Sleep]].'],
      ]],
      ['Wiki', [
        ['Rent', 'Paid by the fifth day of the month (p. 1). See [[Deposit]].', 'Lease.pdf'],
        ['Deposit', 'Returned when you move out, if nothing is damaged (p. 2). See [[Rent]].', 'Lease.pdf'],
        ['Boiler service', 'Once a year, by a certified technician (p. 4). See [[Water pressure]].', 'Boiler manual.pdf'],
        ['Water pressure', 'Read it on the gauge while cold (p. 2). See [[Boiler service]].', 'Boiler manual.pdf'],
        ['Who repairs', 'The landlord, except for damage caused by the tenant (p. 2). See [[Rent]] and [[Boiler service]].', 'Lease.pdf', 'Boiler manual.pdf'],
      ]],
    ] as Dirs,
    papers: [
      ['Lease.pdf', 2, 'Rent is paid by the fifth day of each month.\n\nThe deposit is returned when the tenant moves out, if nothing is damaged.\n\nRepairs are paid by the landlord, except for damage caused by the tenant.'],
      ['Boiler manual.pdf', 4, 'The boiler is serviced once a year, by a certified technician.\n\nWater pressure is read on the gauge while the system is cold.'],
      ['Guitar course.docx', 0, 'Open chords are learned first: E minor, C, G and D.\n\nKeep the right hand moving while the left hand changes the chord.\n\nPractice ten minutes every day. It beats one long session a week.'],
    ] as Paper[],
    prepared: [
      ['Guitar course.docx', [
        { name: 'Open chords', text: 'The first ones to learn: E minor, C, G and D. See [[Right hand]] and [[Daily practice]].' },
        { name: 'Right hand', text: 'It keeps moving while the left hand changes the chord. See [[Open chords]].' },
        { name: 'Daily practice', text: 'Ten minutes every day beats one long session a week. See [[Repetition]] and [[Guitar chords]].' },
      ]],
    ] as Prepared,
    days: [
      [0, '- 08:40 Ask about the rail pass\n- 13:15 Dough rises better next to the radiator\n- 19:02 [[Repetition]]: try from memory first, only then read\n\n- [ ] Buy whole wheat flour\n'],
      [1, '- 09:10 Two chords a day are enough, if it’s every day\n'], [3, '- 18:30 The new route goes through Kyoto. See [[Trip through Japan]]\n'], [4, '- 21:05 When I sleep badly I forget faster. See [[Sleep]]\n'], [9, '- 07:55 A small sketch beats three paragraphs\n'],
    ] as Day[],
    talks: [
      { back: 5, from: 'claude-code', project: 'garden', title: 'When do I prune the vine', ask: 'When do I prune the vine?', reply: 'At the end of winter, before the buds open. Keep a few strong canes.' },
      { back: 8, from: 'chatgpt', project: '', title: 'Packing for the mountains', ask: 'What should I pack for two days in the mountains?', reply: 'Layers, a rain jacket, water and something to eat. See what you already have first.' },
    ] as Talk[],
  },
}

/** Paginile pregătite pentru trecerea jucată, după numele sursei. */
export const prepared = (): Record<string, { name: string; text: string }[]> =>
  Object.fromEntries(here().prepared.map(([source, pages]) => [safe(source), pages.map((p) => ({ name: safe(p.name), text: linked(p.text) }))]))

export function seed(disk: Memory) {
  seedCalendar(disk)
  const data = here()
  let hours = 30
  for (const [dir, notes] of data.dirs)
    for (const [name, text, ...from] of notes) {
      const first = dir === '' && name === data.dirs[0][1][0][0]
      const body = `${first ? '---\npinned: true\n---\n' : ''}${linked(text).trimEnd()}${from.length ? `\n\n## ${word('sources')}\n\n${from.map((f) => `- [[${safe(render(lang(), f))}]]`).join('\n')}` : ''}\n`
      // Cele din rădăcină sunt cele mai noi, deci ele apar la „Continuă gândul”.
      disk.put(`${FOLDERS.note}/${dir ? safe(dir) + '/' : ''}${safe(name)}.md`, body, Date.now() - (hours += dir ? 9 : 2) * 36e5)
    }
  const why = data.dirs[0][1].find(([name]) => start().endsWith(`/${safe(name)}.md`))!
  disk.put(start(), linked(why[1]), Date.now() - 36e5)
  const [forgetting, route] = data.boards
  disk.put(`${FOLDERS.board}/${safe(forgetting)}.excalidraw`, curve(), Date.now() - 40 * 36e5)
  disk.put(`${FOLDERS.board}/${safe(route)}.excalidraw`, trip(), Date.now() - 20 * 36e5)

  for (const [file, pages, text] of data.papers) {
    const name = safe(file), mtime = ago(pages ? 2 : 0.2).getTime()
    disk.put(`${FOLDERS.source}/${name}.md`, `---\ndocument: ${JSON.stringify(name)}\nadded: ${iso(ago(pages ? 6 : 0))}\n${pages ? `pages: ${pages}\n` : ''}---\n\n${text}\n`, mtime)
    disk.put(originals() + name, text + '\n', mtime)
  }

  for (const [back, text] of data.days) disk.put(`${FOLDERS.day}/${iso(ago(back))}.md`, linked(text), ago(back).getTime() - 2 * 36e5)

  for (const { back, from, project, title, ask, reply } of data.talks) {
    const at = ago(back).toISOString()
    const c = talkNote({ id: 'demo-' + back, source: from, project, title, turns: [{ who: 'eu', text: ask, at }, { who: 'ai', text: reply, at }] })
    disk.put(`${FOLDERS.talk}/${c.name}.md`, c.text, c.at)
  }
}
