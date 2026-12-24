import { ArrowRight, CircleDot, Code as CodeIcon, GitPullRequest, Scale } from 'lucide-react'
import type { ReactNode } from 'react'
import { Emblem, Logo, type Pt, Rays, Torn, Under, ink, oval } from '../ink'
import { COMMANDS, LICENSE, REPO } from '../public'
import { articles } from './articles'
import { Drawing } from './art-continut'
import { Chat } from './asistent'
import { Arrow, Box, HUE, Line } from './draw'
import { Command, Prompt } from './copy'
import { ALL } from './faq'
import { demo, Link, id, lang, t } from './lang'
import { Rich } from './rich'
import { Shot, shotDir } from './shot'
import { Code, Demo, GitHubMark, Stars, Start } from './start'
import { rich } from '../marks'
import { Label } from '../fit'

/** Titlul uriaș are loc pentru rânduri scurte. În limbile cu un cuvânt mai lung se micșorează: 1, 2 sau 3. Raza de la capăt ține și ea loc. */
function bulk(text: string) {
  const [first, last = ''] = text.split('<1/>').map((s) => [...s].length), n = Math.max(first, Number(last) + 1.5)
  return n < 10 ? undefined : n < 11 ? 1 : n < 12 ? 2 : 3
}
/** Capul paginii: ce e, un buton, apoi aplicația adevărată, pe calculator și pe telefon. */
export function Hero() {
  return (
    <section className="hero">
      <a className="open" href={REPO} target="_blank" rel="noreferrer"><GitHubMark size={18} />{t('Open source, pe GitHub', 'Open source, on GitHub')}<ArrowRight size={16} aria-hidden="true" /></a>
      <h1 className="mark">{rich(t('Notițele tale și memoria AI, <1/>într-o <2>singură <3>aplicație.</3></2>', 'Your notes and your AI’s memory, <1/>in <3>one app.</3>'), [() => <br />, (c) => <span className="reach">{c}</span>, (c) => <Under color="var(--sun)" seed={6}>{c}</Under>])}<Rays size={56} turn={34} /></h1>
      <p>{t('Scrii și desenezi în fișiere de pe calculatorul tău. Claude, Codex, Cursor și alți asistenți caută și notează în același loc, deci nu le mai explici totul de la început.', 'You write and draw in files on your own computer. Claude, Codex, Cursor, and other assistants search and take notes in the same place, so you don’t have to explain everything again.')}</p>
      <div className="doors"><Start long className="btn ink big" /><Demo className="btn sheet big" /></div>
      <ul className="brief">{t(['Total gratuit', 'Fără cont', 'Fișierele rămân la tine', 'macOS, Windows, Linux'], ['Totally free', 'No account', 'Your files stay with you', 'macOS, Windows, Linux']).map((x) => <li key={x}>{x}</li>)}</ul>
    </section>
  )
}
export function Stage() {
  const src = `${shotDir()}/aplicatia`
  return (
    <div className="stage">
      <div className="sky" aria-hidden="true">
        <svg className="trail" viewBox="0 0 1280 150" preserveAspectRatio="none"><path d="M20 130C120 40 210 40 250 92S170 150 190 80S330 30 470 70S760 140 900 74S1040 20 1130 46" fill="none" stroke="var(--ink)" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="1 12" vectorEffect="non-scaling-stroke" /></svg>
        <div className="emblem"><Emblem width={150} /></div>
      </div>
      {/* Capturi reale din aplicație: node scripts/captura.mjs. Pe ecran mare, `site.js` pune demo-ul în locul pozei. */}
      <div className="screens">
        <figure className="window">
          <div><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" /><a href={demo()} data-live={t('Demo Thinkfold', 'Thinkfold demo')} data-load={t('Se încarcă…', 'Loading…')} data-close={t('Închide demo-ul', 'Close the demo')}>{rich(t('Deschide demo-ul <1>chiar aici</1>', 'Open the live demo <1>right here</1>'), [(c) => <span>{c}</span>])}</a></div>
          <img src={`${src}-1280.webp`} srcSet={`${src}-800.webp 800w, ${src}-1280.webp 1280w, ${src}.webp 2560w`} sizes="(max-width: 620px) 200vw, (max-width: 1180px) 94vw, 1116px" width={2560} height={1600} alt={t('Thinkfold cu notița „De ce uităm” deschisă: textul, o planșă desenată și harta legăturilor.', 'Thinkfold with a note open: the text, a drawn board and the map of links.')} />
        </figure>
        <div className="handset">
          <img src={`${shotDir()}/telefon.webp`} width={780} height={1520} alt={t('Aceeași aplicație pe telefon, cu o notiță de drum și o planșă cu traseul.', 'The same app on a phone, with a trip note and its route on a board.')} />
          <p aria-hidden="true">{t('la fel și pe telefon', 'on your phone, too')}<svg viewBox="0 0 70 46"><Arrow d="M6 36C24 40 42 32 54 10" tip="M54 10l-13 4M54 10l3 13" /></svg></p>
        </div>
      </div>
    </div>
  )
}

const AI: [file: string, name: string][] = [['claude', 'Claude'], ['openai', 'Codex'], ['cursor', 'Cursor'], ['copilot', 'Copilot'], ['gemini', 'Gemini CLI'], ['opencode', 'OpenCode'], ['windsurf', 'Windsurf'], ['ollama', 'Ollama']]
/** Siglele sunt ale proprietarilor lor. Vin din svgl.app și simple-icons și arată doar cu ce merge Thinkfold sau de unde vii. */
const Mark = ({ of }: { of: string }) => <span className="badge"><img src={`/logo/${of}.svg`} alt="" width={30} height={30} loading="lazy" /></span>
export const Logos = () => <ul className="logos" aria-label={t('Asistenți care se conectează la Thinkfold', 'Assistants that connect to Thinkfold')}>{AI.map(([file, name]) => <li key={file}><Mark of={file} />{name}</li>)}</ul>
export const Works = () => <section className="works"><h2>{t('Merge cu asistentul AI pe care îl ai deja', 'Works with the AI assistant you already have')}</h2><Logos /></section>

/** Aplicațiile cunoscute și ce din ele găsești aici. Doar ce există, fără să le vorbim de rău. */
const SWAPS = (): [file: string, app: string, here: string, text: string][] => [
  ['notion', 'Notion', t('Pagini și dosare', 'Pages and folders'), t('Titluri, tabele, căsuțe și poze, în dosare puse unul în altul.', 'Headings, tables, checkboxes and images, in nested folders.')],
  ['obsidian', 'Obsidian', t('Legături și hartă', 'Links and a map'), t('Fișiere text la tine, [[legături]] și o hartă pe care te apropii.', 'Plain files on your computer, [[links]] and a map you zoom into.')],
  ['evernote', 'Evernote', t('Tot ce ai adunat', 'Everything you saved'), t('Documente și texte, găsite după un cuvânt.', 'Documents and text, found by a single word.')],
  ['onenote', 'OneNote', t('Desen lângă text', 'Drawing next to text'), t('O planșă liberă în notiță, cu forme, săgeți și bilețele.', 'A free board inside the note, with shapes, arrows and stickies.')],
  ['keep', 'Google Keep', t('Notare rapidă', 'Quick capture'), t('O scurtătură, un rând, și ideea e în pagina de azi.', 'One shortcut, one line, and it is on today’s page.')],
  ['todoist', 'Todoist', t('Lista de făcut', 'The to-do list'), t('Căsuțele din toate notițele, strânse la un loc.', 'Checkboxes from all your notes, gathered together.')],
  ['trello', 'Trello', t('Bilețele pe planșă', 'Cards on a board'), t('Le muți cu mâna, le legi cu săgeți, fără coloane fixe.', 'Move them by hand, join them with arrows, no fixed columns.')],
]
export function Replace() {
  return (
    <section className="swap">
      <header><h2 className="mark">{rich(t('Totul într-o <1>singură aplicație</1>', 'Everything in <1>one app</1>'), [(c) => <Under color="var(--sun)" seed={6}>{c}</Under>])}</h2><p className="lead">{t('Gândurile se risipesc prin multe aplicații. Aici stau într-un singur loc.', 'Thoughts get scattered across many apps. Here they stay in one place.')}</p></header>
      <ul>
        {SWAPS().map(([file, app, here, text]) => (
          <li key={file}><p className="was"><Mark of={file} />{app}<svg viewBox="0 0 54 24" aria-hidden="true"><Arrow d="M3 14C16 6 32 6 48 13" tip="M48 13l-11 -6M48 13l-10 7" /></svg></p><h3>{here}</h3><p>{text}</p></li>
        ))}
        <li className="ours"><Logo size={27} /><h3>{t('Toate, legate între ele', 'All of it, linked together')}</h3><Start className="btn sheet" /></li>
      </ul>
      <p className="fair">{rich(t('Ce nu înlocuiește: scrisul în echipă, în timp real, și bazele de date ca în Notion. <1>Comparația întreagă</1>', 'What it does not replace: real-time work in a team, and databases like the ones in Notion. <1>The full comparison</1>'), [(c) => <Link href="/comparatie">{c}</Link>])}</p>
    </section>
  )
}

/** Cele trei promisiuni, cât se poate de mari. */
export function Vows() {
  const list = (all: string[]) => <ul className="ticks">{all.map((x) => <li key={x}>{x}</li>)}</ul>
  return (
    <section className="vows">
      <article className="free">
        <h2 className="mark" data-size={bulk(t('Total<1/>gratuit.', 'Totally<1/>free.'))}>{rich(t('Total<1/>gratuit.', 'Totally<1/>free.'), [() => <br />])}<Rays size={70} turn={30} /></h2>
        {list([t('Toate funcțiile, pentru oricine', 'Every feature, for everyone'), t('Fără cont, fără card, fără perioadă de probă', 'No account, no card, no trial period'), t('Câte notițe vrei, pe câte calculatoare vrei', 'As many notes as you want, on as many computers as you want'), t('Open source, licența {LICENSE}: îl folosești și la serviciu', 'Open source under {LICENSE}, so you can use it at work too', { LICENSE })])}
        <div className="doors"><Start long className="btn sheet big" /><Code /></div>
      </article>
      <article className="control">
        <h2 className="mark">{t('Control maxim.', 'Full control.')}</h2>
        {list(t(['Notițele sunt fișiere obișnuite, în folderul tău', 'Le deschizi cu alt program sau le copiezi unde vrei', 'Tu alegi ce asistent le citește, sau niciunul', 'Pleci când vrei, cu tot ce ai scris'], ['Notes are plain files, in your own folder', 'Open them in any editor, or copy them anywhere', 'You choose which assistant reads them, or none', 'Leave whenever you want, with everything you wrote']))}
      </article>
      <article className="safe">
        <h2 className="mark">{t('Securizat.', 'Secure.')}</h2>
        {list(t(['Aplicația răspunde doar pe calculatorul tău', 'Nu te urmărim, iar notițele nu trec pe la noi', 'Legătura cu telefonul e criptată, prin Tailscale', 'Codul e la vedere: oricine îl poate verifica'], ['The app only answers on your own computer', 'No tracking, and your notes never pass through us', 'The connection to your phone is encrypted, over Tailscale', 'The code is open: anyone can check it']))}
        <p className="all"><Link href="/securitate">{t('Cum sunt păzite notițele', 'How your notes are protected')}</Link></p>
      </article>
    </section>
  )
}

/** Trei niveluri de apropiere ale hărții: dosare, un dosar, o notiță. */
function Levels() {
  const folder = (x: number, y: number, fill: string, text: string, seed: number) => (
    <g>
      <path d={ink([[x, y + 8], [x, y], [x + 34, y], [x + 40, y + 8], [x + 94, y + 8], [x + 92, y + 52], [x + 2, y + 50], [x, y + 8]], seed)} fill={fill} stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" />
      <Label x={x + 47} y={y + 36} textAnchor="middle" fontSize="17" max={82}>{text}</Label>
    </g>
  )
  const dot = (x: number, y: number, rx: number, fill: string, text: string, seed: number) => (
    <g><path d={oval(x, y, rx, 22, seed)} fill={fill} stroke="var(--ink)" strokeWidth="2.2" /><Label x={x} y={y + 6} textAnchor="middle" fontSize="16">{text}</Label></g>
  )
  const lines = (pts: Pt[][]) => pts.map((p, i) => <Line key={i} p={p} seed={i + 4} />)
  return (
    <ol className="levels" aria-label={t('Harta se apropie pe trei niveluri', 'The map zooms in on three levels')}>
      <li>
        <svg viewBox="0 0 240 170" aria-hidden="true">{lines([[[62, 48], [172, 62]], [[60, 62], [118, 122]], [[176, 84], [128, 122]]])}{folder(14, 22, HUE.yellow, t('Gătit', 'Cooking'), 2)}{folder(132, 46, HUE.blue, t('Drumuri', 'Trips'), 3)}{folder(72, 108, HUE.green, t('Învățat', 'Learning'), 5)}</svg>
        <p>{rich(t('<1>De departe</1> vezi dosarele.', '<1>From afar</1> you see folders.'), [(c) => <b>{c}</b>])}</p>
      </li>
      <li>
        <svg viewBox="0 0 240 170" aria-hidden="true">{lines([[[120, 84], [56, 36]], [[120, 84], [186, 40]], [[120, 84], [70, 140]], [[120, 84], [178, 134]]])}{dot(56, 36, 46, HUE.green, t('Maia', 'Starter'), 2)}{dot(186, 40, 46, HUE.green, t('Aluat', 'Dough'), 3)}{dot(68, 140, 50, HUE.green, t('Cuptor', 'Oven'), 4)}{dot(180, 134, 50, HUE.yellow, t('Schiță', 'Sketch'), 5)}{dot(120, 86, 54, HUE.violet, t('Gătit', 'Cooking'), 6)}</svg>
        <p>{rich(t('<1>Te apropii</1> și apare ce e în dosar.', '<1>Move closer</1> to see what is inside.'), [(c) => <b>{c}</b>])}</p>
      </li>
      <li>
        <svg viewBox="0 0 240 170" aria-hidden="true">
          <path d={ink([[36, 10], [204, 8], [202, 162], [38, 160], [36, 10]], 7)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
          <Label x="54" y="42" fontSize="19">{t('Pâine cu maia', 'Sourdough')}</Label>
          {[0.95, 0.7, 0.85].map((w, i) => <Line key={i} p={[[54, 66 + i * 19], [54 + 132 * w, 66 + i * 19]]} seed={i + 2} color="#8fa4bb" width={2.8} />)}
          <path d="M52 122H186V146H52Z" fill={HUE.yellow} /><Label x="58" y="139" fontSize="15" max={114}>{t('o noapte la rece', 'overnight, cold')}</Label>
        </svg>
        <p>{rich(t('<1>Aproape de tot</1> e notița.', '<1>All the way in</1> is the note.'), [(c) => <b>{c}</b>])}</p>
      </li>
    </ol>
  )
}

/** O notiță care iese ca hârtie sau ca fișier. */
const Exits = () => (
  <svg className="exits" viewBox="0 0 560 250" aria-hidden="true">
    <path d={ink([[30, 26], [186, 20], [192, 232], [36, 236], [30, 26]], 5)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.8" strokeLinejoin="round" />
    <Label x="50" y="62" fontSize="19">{t('Pâine cu maia', 'Sourdough')}</Label>
    {[0.95, 0.7, 0.86, 0.5].map((w, i) => <Line key={i} p={[[52, 88 + i * 21], [52 + 116 * w, 87 + i * 21]]} seed={i + 2} color="#8fa4bb" width={3} />)}
    <path d="M52 176H168V214H52Z" fill={HUE.yellow} /><Arrow d="M64 204Q100 172 154 188" />
    {([[84, 'PDF', HUE.red], [126, 'Word', HUE.blue], [168, 'HTML', HUE.green], [210, 'Markdown', HUE.white]] as const).map(([, name, fill], i) => (
      <g key={name}><Arrow d={`M210 ${128 + (i - 1.5) * 8}Q270 ${128 + (i - 1.5) * 24} 330 ${40 + i * 58}`} tip={`M330 ${40 + i * 58}l-13 ${i < 2 ? -1 : -6}M330 ${40 + i * 58}l-9 ${i < 2 ? 10 : 5}`} /><Box x={344} y={18 + i * 58} w={150} h={44} fill={fill} text={name} seed={i + 3} size={22} turn={i % 2 ? 1.4 : -1.4} /></g>
    ))}
  </svg>
)

const Panel = ({ tint, name, text, children, at }: { tint: string; name: ReactNode; text: ReactNode; children: ReactNode; at?: string }) => <article className={`idea ${tint}`} id={at}><div className="tell"><h3 className="mark">{name}</h3><p>{text}</p></div>{children}</article>
/** Ce știe aplicația: o idee pe panou, fiecare cu poza ei adevărată. */
export function Panels() {
  return (
    <section className="all-in">
      <h2 className="mark">{rich(t('O aplicație. <1>Loc pentru orice.</1>', 'One app. <1>Room for anything.</1>'), [(c) => <Under color="var(--leaf)" seed={5}>{c}</Under>])}</h2>
      <div className="panels">
        <Panel tint="i-yellow i-wide" name={t('Gândește desenând', 'Think by drawing')} text={t('O planșă liberă lângă fiecare notiță: forme, săgeți, bilețele. O vezi direct în text.', 'A free board next to every note: shapes, arrows, stickies. You see it right in the text.')}><Shot of="plansa" alt={t('O planșă din Thinkfold cu un grafic desenat: cât ții minte în timp, cu și fără recapitulare.', 'A board in Thinkfold with a drawn chart: how much you remember over time, with and without review.')} /></Panel>
        <Panel tint="i-blue i-quick" name={t('Prinde orice', 'Catch anything')} text={<Rich>{t('Apeși `⌘J` sau `Ctrl J`, scrii un rând, iar el te așteaptă în pagina de azi.', 'Press `⌘J` or `Ctrl J`, type a line, and it waits for you on today’s page.')}</Rich>}><Shot of="notare" alt={t('Fereastra de notare rapidă din Thinkfold, deschisă peste o notiță, cu un rând scris.', 'The quick capture window in Thinkfold, open over a note, with one line typed.')} /></Panel>
        <Panel tint="i-violet i-full" name={t('O hartă pe care te apropii', 'A map you zoom into')} text={<Rich>{t('Scrii `[[` și alegi o notiță. Harta se desenează singură, iar tu te apropii și te depărtezi, ca pe o hartă de drumuri.', 'Type `[[` and pick a note. The map draws itself, and you move in and out, like on a road map.')}</Rich>}><Levels /><Shot of="harta" alt={t('Harta din Thinkfold văzută de departe: dosarele ca niște ținuturi, cu numele și numărul de notițe.', 'The Thinkfold map seen from afar: folders like regions, with their names and number of notes.')} /></Panel>
        <Panel tint="i-green i-third" name={t('De făcut', 'To do')} text={t('Căsuțele din toate notițele, într-o listă.', 'Checkboxes from all your notes, in one list.')}><Shot of="de-facut" alt={t('Lista De făcut din Thinkfold, cu căsuțele adunate din toate notițele.', 'The to-do list in Thinkfold, with checkboxes gathered from every note.')} /></Panel>
        <Panel tint="i-peach i-third" name={t('Calendar', 'Calendar')} text={t('Abonamente, plăți și zile de naștere, pe o foaie pe care o rupi la sfârșit de lună.', 'Subscriptions, payments and birthdays, on a page you tear off at the end of the month.')}><Shot of="zile" alt={t('Calendarul din Thinkfold, cu siglele abonamentelor în zilele în care se plătesc.', 'The calendar in Thinkfold, with subscription logos on the days they are due.')} /></Panel>
        <Panel tint="i-blue i-third" name={t('Căutare', 'Search')} text={t('Un cuvânt din titlu sau din text ajunge.', 'One word from the title or the text is enough.')}><Shot of="cautare" alt={t('Căutarea din Thinkfold, cu rezultate pentru un cuvânt scris.', 'Search in Thinkfold, with results for a typed word.')} /></Panel>
        <Panel tint="i-white" name={t('Pe hârtie sau ca fișier', 'On paper, or as a file')} text={t('Orice notiță se tipărește sau se salvează ca PDF, Word, HTML ori Markdown.', 'Print any note, or save it as PDF, Word, HTML or Markdown.')}><Exits /></Panel>
        <Panel tint="i-green i-wide i-phone" name={t('Și pe telefon, de oriunde', 'On your phone, from anywhere')} text={<><Rich>{t('Scrii `thinkfold phone on` și deschizi aceleași notițe pe telefon, prin rețeaua ta Tailscale, criptat cap la cap. Calculatorul rămâne pornit, fiindcă notițele stau pe el.', 'Type `thinkfold phone on` and open the same notes on your phone, over your own Tailscale network, end-to-end encrypted. The computer stays on, because the notes live there.')}</Rich>{' '}<Link href="/telefon">{t('Cum pornești', 'How to start')}</Link></>}><Shot of="telefon" alt={t('Thinkfold pe telefon, cu o notiță de drum și o planșă cu traseul.', 'Thinkfold on a phone, with a trip note and its route on a board.')} narrow /></Panel>
      </div>
      <p className="all"><Link href="/functii">{t('Toate funcțiile, cu capturi din aplicație', 'Every feature, with screenshots from the app')}</Link></p>
    </section>
  )
}

/** Un teanc de documente din care ies pagini legate. */
function Papers() {
  const doc = (x: number, y: number, turn: number, tag: string, fill: string, seed: number) => (
    <g transform={`rotate(${turn} ${x + 70} ${y + 90})`}>
      <path d={ink([[x, y], [x + 112, y], [x + 140, y + 28], [x + 140, y + 180], [x, y + 180], [x, y]], seed)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
      <path d={`M${x + 112} ${y}V${y + 28}H${x + 140}`} fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d={ink([[x - 10, y + 16], [x + 72, y + 14], [x + 70, y + 46], [x - 8, y + 44], [x - 10, y + 16]], seed + 1)} fill={fill} stroke="var(--ink)" strokeWidth="2.2" />
      <Label x={x + 31} y={y + 37} textAnchor="middle" fontSize="18">{tag}</Label>
      {[0.9, 0.75, 0.95, 0.6, 0.85].map((w, i) => <Line key={i} p={[[x + 16, y + 72 + i * 20], [x + 16 + 108 * w, y + 72 + i * 20]]} seed={i + seed} color="#8fa4bb" width={2.8} />)}
    </g>
  )
  const page = (x: number, y: number, title: string, from: string, fill: string, seed: number) => (
    <g>
      <path d={ink([[x, y], [x + 168, y + 1], [x + 166, y + 92], [x + 2, y + 90], [x, y]], seed)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <Label x={x + 14} y={y + 27} fontSize="19">{title}</Label>
      <Line p={[[x + 14, y + 42], [x + 150, y + 42]]} seed={seed} color="#8fa4bb" width={2.6} /><Line p={[[x + 14, y + 56], [x + 112, y + 56]]} seed={seed + 1} color="#8fa4bb" width={2.6} />
      <path d={`M${x + 10} ${y + 66}H${x + 156}V${y + 84}H${x + 10}Z`} fill={fill} /><Label x={x + 16} y={y + 80} fontSize="14" max={140} en="">{t('din {from}', 'from {from}', { from })}</Label>
    </g>
  )
  return (
    <div className="papers" aria-hidden="true">
      <svg className="stack" viewBox="0 0 290 280">{doc(18, 34, -9, 'PDF', HUE.red, 9)}{doc(74, 56, -1, 'DOCX', HUE.blue, 6)}{doc(132, 78, 8, 'PPTX', HUE.yellow, 3)}</svg>
      <svg className="across" viewBox="0 0 120 90"><path d="M4 66C24 20 56 14 70 40S60 74 52 60S70 16 108 26" fill="none" stroke="#dce7f3" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="1 11" /><path d="M96 14l16 13-18 9" fill="none" stroke="var(--sun)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <svg className="pages" viewBox="0 0 440 290">
        <g className="links" fill="none" stroke="var(--sun)" strokeWidth="3.4" strokeLinecap="round">{['M150 72Q214 24 276 54', 'M92 112Q70 168 128 204', 'M354 112Q372 176 302 208', 'M168 96Q220 150 252 200'].map((d) => <path key={d} d={d} pathLength={1} />)}</g>
        {page(8, 20, t('Centrală', 'Boiler'), t('manual.pdf', 'manual.pdf'), HUE.red, 2)}{page(264, 20, t('Garanție', 'Deposit'), t('contract.docx', 'contract.docx'), HUE.blue, 4)}{page(132, 190, t('Revizia anuală', 'Yearly check'), t('manual.pdf', 'manual.pdf'), HUE.red, 6)}
      </svg>
    </div>
  )
}
export function Wiki() {
  return (
    <section className="wiki" id={id('documente')}>
      <Torn seed={41} />
      <div>
        <header>
          <h2 className="mark">{rich(t('Documentele tale devin <1>un wiki</1>', 'Your documents become <1>a wiki</1>'), [(c) => <Under color="var(--sun)" seed={4}>{c}</Under>])}</h2>
          <p>{t('Alegi PDF-uri, fișiere Word și PowerPoint, pagini HTML, Markdown sau text. Asistentul pe care îl ai deja, Claude Code, Codex sau un model local prin Ollama, scrie din ele pagini scurte, legate între ele.', 'Pick PDFs, Word and PowerPoint files, HTML pages, Markdown or text. The assistant you already have, Claude Code, Codex or a local model through Ollama, turns them into short pages, linked together.')}</p>
        </header>
        <Papers />
        <ul className="promises">
          {t([['Cu sursa la vedere', 'Fiecare pagină spune din ce document vine, ca să poți verifica.'], ['Se poate anula', 'Orice rulare o dai înapoi. Ce ai schimbat tu de atunci rămâne.'], ['Alegi unde ajunge textul', 'Cu Claude Code sau Codex, ajunge la Anthropic, respectiv OpenAI. Cu Ollama rămâne pe calculator.']],
            [['The source in plain sight', 'Every page says which document it comes from, so you can check.'], ['You can undo it', 'Take back any run. What you changed since then stays.'], ['You choose where the text goes', 'With Claude Code or Codex it goes to Anthropic or OpenAI. With Ollama it stays on your computer.']]).map(([name, text]) => <li key={name}><h3>{name}</h3><p>{text}</p></li>)}
        </ul>
        <p className="all"><Link href="/documente">{t('Cum merge, pas cu pas', 'How it works, step by step')}</Link></p>
      </div>
      <Torn seed={43} flip />
    </section>
  )
}

export function Talks() {
  return (
    <section className="talks">
      <div>
        <h2 className="mark">{rich(t('Întreabă-ți <1>notițele</1>', 'Ask your <1>notes</1>'), [(c) => <Under color="var(--sun)" seed={8}>{c}</Under>])}</h2>
        <p>{t('Conectezi asistentul tău AI, iar el caută, citește, scrie și leagă notițe. Tu alegi ce rămâne.', 'Connect your AI assistant and it searches, reads, writes and links your notes. You decide what stays.')}</p>
        <ul className="names" aria-label={t('Ce poate face asistentul', 'What the assistant can do')}>{t(['caută', 'citește', 'scrie', 'leagă', 'bifează'], ['searches', 'reads', 'writes', 'links', 'ticks off']).map((a) => <li key={a}>{a}</li>)}</ul>
        <p>{t('Ce citește ajunge la firma care l-a făcut. Fără asistent, Thinkfold merge la fel.', 'Whatever it reads goes to the company behind it. Without an assistant, Thinkfold works just the same.')}</p>
        <p className="all"><Link href="/asistenti">{t('Ce poate face un asistent', 'What an assistant can do')}</Link></p>
      </div>
      <Chat />
    </section>
  )
}

/** Patru feluri de folosire, fiecare cu altă hârtie. */
export function Examples() {
  return (
    <section className="tale uses">
      <header><h2 className="mark">{rich(t('Încape <1>orice</1>', 'Use it for <1>anything</1>'), [(c) => <Under color="var(--marker)" seed={4}>{c}</Under>])}</h2><p className="lead">{t('E pentru oricine. Iată patru feluri de a începe.', 'It’s for anyone. Here are four ways to start.')}</p></header>
      <div className="pile">
        <article className="use u1">
          <i className="tape" aria-hidden="true" />
          <h3>{t('Rețete', 'Recipes')}</h3>
          <ol>{t(['Hrănești maiaua', 'Amesteci apă, făină, sare', 'Lași o noapte la rece'], ['Feed the starter', 'Mix water, flour, salt', 'Leave it cold overnight']).map((x) => <li key={x}>{x}</li>)}</ol>
          <p>{t('Notezi ce ai schimba data viitoare, iar rețeta devine a ta.', 'Write down what you would change next time, and the recipe becomes yours.')}</p>
        </article>
        <article className="use u2">
          <i className="pin" aria-hidden="true" />
          <h3>{t('Călătorii', 'Trips')}</h3>
          <svg viewBox="0 0 300 96" aria-hidden="true"><Box x={4} y={40} w={76} h={40} fill="#ffe9ab" text={t('Tokyo', 'Tokyo')} seed={2} size={17} /><Box x={112} y={8} w={76} h={40} fill="#d5f2df" text={t('Kyoto', 'Kyoto')} seed={3} size={17} /><Box x={220} y={46} w={76} h={40} fill="#cfe3ff" text={t('Osaka', 'Osaka')} seed={4} size={17} /><Arrow d="M82 54Q98 48 106 34" tip="M106 34l-10 5M106 34l1 11" /><Arrow d="M192 32Q210 36 218 52" tip="M218 52l-3 -11M218 52l-11 -3" /></svg>
          <p>{t('Traseul pe planșă, biletele și bagajul în notiță.', 'The route on a board, tickets and packing in the note.')}</p>
        </article>
        <article className="use u3">
          <h3>{t('Învățat', 'Learning')}</h3>
          <blockquote>{t('De ce crește aluatul?', 'Why does dough rise?')}</blockquote>
          <p>{rich(t('Titlul e întrebarea, notița e răspunsul. Încerci întâi din memorie. <1>De ce merge așa</1>.', 'The title is the question, the note is the answer. Try from memory first. <1>Why this works</1>.'), [(c) => <Link href="/blog/de-ce-uitam">{c}</Link>])}</p>
        </article>
        <article className="use u4">
          <i className="tape" aria-hidden="true" />
          <h3>{t('Proiecte', 'Projects')}</h3>
          <ul>{t(['măsurat bucătăria', 'ales culoarea', 'sunat la electrician'], ['measure the kitchen', 'pick the color', 'call the electrician']).map((x, i) => <li key={x} className={i ? undefined : 'ok'}>{x}</li>)}</ul>
          <p>{t('Căsuțele din toate notițele se adună în „De făcut”.', 'Checkboxes from all your notes gather in “To do”.')}</p>
        </article>
      </div>
    </section>
  )
}

/** Codul la vedere: ce poți face cu el, plus instalarea de mână. */
export function Open() {
  const doors: [ReactNode, string, string, string][] = [
    [<CodeIcon key="c" />, REPO, t('Citește codul', 'Read the code'), t('tot ce rulează la tine', 'everything that runs on your computer')],
    [<GitPullRequest key="p" />, `${REPO}/blob/main/CONTRIBUTING.md`, t('Contribuie', 'Contribute'), t('o idee, o reparație, o traducere', 'an idea, a fix, a translation')],
    [<CircleDot key="i" />, `${REPO}/issues`, t('Raportează o problemă', 'Report a problem'), t('sau cere ceva ce lipsește', 'or ask for something missing')],
    [<Scale key="l" />, '', t('Licența {LICENSE}', '{LICENSE} license', { LICENSE }), t('îl folosești, îl schimbi, îl dai mai departe', 'use it, change it, pass it on')],
  ]
  return (
    <section className="build">
      <div>
        <h2 className="mark">{rich(t('Făcut <1>la vedere</1>', 'Built <1>in the open</1>'), [(c) => <Under color="var(--sun)" seed={3}>{c}</Under>])}</h2>
        <p>{t('Thinkfold e open source: oricine îi poate citi codul. Dacă îți place, o stea pe GitHub îi ajută și pe alții să-l găsească.', 'Thinkfold is open source: anyone can read its code. If you like it, a star on GitHub helps others find it.')}</p>
        <Stars className="gh large" />
        <ul className="paths">{doors.map(([icon, href, name, text]) => <li key={name}>{href ? <a href={href} target="_blank" rel="noreferrer">{icon}<b>{name}</b><span>{text}</span></a> : <Link href="/licenta">{icon}<b>{name}</b><span>{text}</span></Link>}</li>)}</ul>
      </div>
      <div className="term">
        <p>{t('De mână, cu Node 22 sau mai nou:', 'By hand, with Node 22 or later:')}</p>
        <Command text={COMMANDS[0]} />
        <Command text={`${COMMANDS[1]} --dry-run`} />
        <Command text={COMMANDS[1]} />
        <p><Rich>{t('`--dry-run` arată planul fără să schimbe ceva. [Toți pașii](/instalare#de-mana).', '`--dry-run` shows the plan without changing anything. [All the steps](/instalare#de-mana).')}</Rich></p>
        <p>{rich(t('La serviciu: fără urmărire, cu un fișier de reguli pentru IT. <1>Pentru firme</1>.', 'At work: no tracking, and a rules file for IT. <1>For companies</1>.'), [(c) => <Link href="/firme">{c}</Link>])}</p>
      </div>
    </section>
  )
}

/** Instalarea: un mesaj pentru asistent și ce urmează după el. */
export function Install() {
  const steps = t<[string, string][]>([['Copiezi mesajul', 'În el scrie unde sunt pașii.'], ['Îl dai asistentului', 'Îți spune ce urmează să facă, tu îi dai voie, iar el instalează.'], ['Scrii', 'Thinkfold se deschide pe calculator, iar asistentul îți găsește notițele.']],
    [['Copy the message', 'It tells your assistant where the steps are.'], ['Give it to your assistant', 'It says what it is about to do, you agree, and it installs.'], ['Write', 'Thinkfold opens on your computer, and your assistant can find your notes.']])
  return (
    <section className="steps" id={id('instaleaza', 'install')}>
      <h2 className="mark">{rich(t('Se instalează <1>dintr-un mesaj</1>', 'It installs <1>from one message</1>'), [(c) => <Under color="var(--sun)" seed={6}>{c}</Under>])}</h2>
      <Prompt><Link href="/instalare#de-mana" className="enter">{t('Sau de mână, cu două comenzi', 'Or by hand, with two commands')}</Link></Prompt>
      <ol>{steps.map(([name, text], i) => <li key={name}><b aria-hidden="true">{i + 1}</b><div><h3>{name}</h3><p>{text}</p></div></li>)}</ol>
    </section>
  )
}

export function Questions() {
  return (
    <section className="tale often">
      <h2 className="mark">{rich(t('<1>Întrebări</1> care vin des', '<1>Questions</1> people ask'), [(c) => <Under color="var(--sun)" seed={8}>{c}</Under>])}</h2>
      <div className="folds">{ALL(lang()).filter((x) => x.home).map((x, i) => <details key={x.q} open={i === 0}><summary><h3>{x.q}</h3></summary><p><Rich>{x.a}</Rich></p></details>)}</div>
      <p className="all"><Link href="/intrebari">{t('Toate întrebările', 'All the questions')}</Link></p>
    </section>
  )
}

export function Latest() {
  return (
    <section className="tale latest">
      <h2 className="mark">{rich(t('Din <1>blog</1>', 'From the <1>blog</1>'), [(c) => <Under color="var(--sun)" seed={9}>{c}</Under>])}<Rays size={34} turn={30} /></h2>
      <ul>{articles(lang()).slice(0, 3).map((a) => <li key={a.slug}><Link href={`/blog/${a.key}`}><Drawing of={a.key} /><b>{a.title}</b><span>{a.description}</span></Link></li>)}</ul>
      <p className="all"><Link href="/blog">{t('Toate articolele', 'All the articles')}</Link></p>
    </section>
  )
}
