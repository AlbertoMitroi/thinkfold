import type { ReactNode } from 'react'
import { type Lang, pick } from '../../core/lang'
import { ink, oval } from '../ink'
import { HUE, Line } from './draw'

/** Ce știe aplicația, pentru datele structurate și llms.txt. Doar ce există. */
const LIST: [ro: string, en: string][] = [
  ['Fișiere obișnuite pe calculatorul tău: notițe în Markdown, planșe în Excalidraw', 'Plain files on your own computer: notes in Markdown, boards in Excalidraw'],
  ['Notițe cu titluri, liste, căsuțe, tabele, cod și imagini', 'Notes with headings, lists, checkboxes, tables, code and images'],
  ['Planșe cu desen liber, forme, săgeți și bilețele', 'Boards for free drawing, shapes, arrows and sticky notes'],
  ['Legături între notițe și o hartă desenată singură, cu apropiere pe niveluri: dosare, apoi notițe', 'Links between notes and a map that draws itself and zooms from folders down to single notes'],
  ['Wiki din documentele tale (PDF, Word, PowerPoint, HTML, Markdown, text, CSV), cu sursa la fiecare pagină și anulare', 'A wiki made from your documents (PDF, Word, PowerPoint, HTML, Markdown, text, CSV), with the source on every page and undo'],
  ['Dosare adevărate, unul în altul, oricât de adânc', 'Real folders, nested as deep as you like'],
  ['Notare rapidă în pagina de azi, cu ⌘J sau Ctrl J', 'Quick capture into today’s page, with ⌘J or Ctrl J'],
  ['Calendar cu abonamente, plăți, zile de naștere și evenimente, plus câte o pagină pentru fiecare zi', 'A calendar with subscriptions, payments, birthdays and events, plus one page for every day'],
  ['Lista „De făcut”, adunată din căsuțele din toate notițele', 'A to-do list gathered from the checkboxes in all your notes'],
  ['Etichete și notițe fixate', 'Tags and pinned notes'],
  ['Căutare în titluri și în conținut, cu ⌘K sau Ctrl K', 'Search in titles and text, with ⌘K or Ctrl K'],
  ['Șabloane pentru notițe noi', 'Templates for new notes'],
  ['Gunoi cu restaurare', 'A trash you can restore from'],
  ['Server MCP local: asistentul tău AI caută, citește, scrie și leagă notițe', 'A local MCP server: your AI assistant searches, reads, writes and links notes'],
  ['Comenzi de terminal, cu răspuns în JSON pentru scripturi', 'Terminal commands, with JSON output for scripts'],
  ['Acces de pe telefon, prin rețeaua ta Tailscale', 'Access from your phone, over your own Tailscale network'],
  ['Import din foldere Markdown, Obsidian, Notion și din exporturile ChatGPT și Claude', 'Import from Markdown folders, Obsidian, Notion, and ChatGPT and Claude exports'],
  ['Tipărire și export: PDF, Word, HTML, Markdown, text, imagini ale planșelor sau tot folderul ca arhivă ZIP', 'Print and export: PDF, Word, HTML, Markdown, text, board images, or the whole folder as a ZIP archive'],
  ['Mod întunecat și mărimea textului', 'Dark mode and adjustable text size'],
]
export const FEATURES = (l: Lang) => LIST.map((f) => pick(l)(...f))

const Icon = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 84 66" aria-hidden="true">{children}</svg>
/** Funcțiile mici de pe prima pagină, fiecare cu semnul ei. */
export const SMALL: { name: [string, string]; text: [string, string]; icon: ReactNode }[] = [
  { name: ['Calendar', 'Calendar'], text: ['Abonamente, plăți și zile de naștere, lângă pagina fiecărei zile.', 'Subscriptions, payments and birthdays, next to each day’s page.'], icon: <Icon><path d={ink([[12, 14], [72, 14], [72, 58], [12, 58], [12, 14]], 3)} fill="#fff" stroke="var(--ink)" strokeWidth="2.4" /><path d="M12 14H72V27H12Z" fill="#f0705a" stroke="var(--ink)" strokeWidth="2.4" /><path d="M26 18V7M58 18V7" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />{[24, 38, 52].flatMap((x) => [36, 47].map((y) => <path key={`${x}${y}`} d={oval(x + 4, y, 3.4, 3.4, x)} fill={x === 38 && y === 47 ? 'var(--sun)' : '#c6d3e0'} />))}</Icon> },
  { name: ['De făcut', 'To do'], text: ['Căsuțele din toate notițele, la un loc. Bifezi direct din listă.', 'The checkboxes from all your notes, in one place. Tick them right in the list.'], icon: <Icon>{[12, 38].map((y, i) => <g key={y}><path d={ink([[12, y], [30, y], [30, y + 18], [12, y + 18], [12, y]], i + 2)} fill="#fff" stroke="var(--ink)" strokeWidth="2.4" /><Line p={[[42, y + 10], [i ? 66 : 76, y + 10]]} color="#8fa4bb" width={3.4} seed={i} /></g>)}<path d="M15 20l6 8 14-20" fill="none" stroke="var(--leaf)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></Icon> },
  { name: ['Etichete', 'Tags'], text: ['Scrii #călătorii oriunde în text și strângi notițele la un loc.', 'Write #travel anywhere in the text and gather those notes together.'], icon: <Icon><path d={ink([[8, 32], [28, 12], [76, 12], [76, 52], [28, 52], [8, 32]], 5)} fill={HUE.yellow} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" /><path d={oval(27, 32, 4, 4, 3)} fill="#fff" stroke="var(--ink)" strokeWidth="2" /><path d="M50 21L44 44M61 21L55 44M42 28H64M40 37H62" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" /></Icon> },
  { name: ['Căutare', 'Search'], text: ['Găsești după un cuvânt din titlu sau din text, fără să iei mâna de pe taste.', 'Find a word from a title or the text without leaving the keyboard.'], icon: <Icon><path d={oval(38, 28, 21, 20, 4)} fill="#e6f6fd" stroke="var(--ink)" strokeWidth="3" /><path d="M54 43L74 60" stroke="var(--ink)" strokeWidth="6" strokeLinecap="round" /><Line p={[[27, 25], [48, 24]]} color="var(--link)" width={3} /><Line p={[[27, 33], [41, 33]]} color="#8fa4bb" width={3} /></Icon> },
  { name: ['Șabloane', 'Templates'], text: ['Proiect, întâlnire, ce ai citit: pornești de la o formă, nu de la zero. Îți faci și tu altele.', 'Project, meeting, what you read: start from a shape, not from zero. Make your own too.'], icon: <Icon><path d="M30 6H76V46H30Z" fill="none" stroke="var(--ink)" strokeWidth="2" strokeDasharray="5 5" /><path d={ink([[10, 18], [56, 18], [56, 60], [10, 60], [10, 18]], 6)} fill="#fff" stroke="var(--ink)" strokeWidth="2.4" /><Line p={[[18, 28], [40, 28]]} width={3.4} /><Line p={[[18, 39], [48, 39]]} color="#8fa4bb" width={3} seed={3} /><Line p={[[18, 49], [42, 49]]} color="#8fa4bb" width={3} seed={4} /></Icon> },
  { name: ['Mod întunecat', 'Dark mode'], text: ['Pentru gândurile de seară. Alegi și cât de mare e textul.', 'For evening thoughts. You also choose how large the text is.'], icon: <Icon><path d={ink([[10, 8], [74, 8], [74, 58], [10, 58], [10, 8]], 7)} fill="#1b2c44" stroke="var(--ink)" strokeWidth="2.4" /><path d="M46 16C30 20 28 44 46 48C32 52 20 42 24 30C27 20 36 14 46 16Z" fill="var(--sun)" /><path d="M58 20v6M55 23h6M64 38v6M61 41h6" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></Icon> },
]
