import { ink, oval } from '../ink'
import { Arrow, Art, Box, Bubble, HUE, Line, Sheet } from './draw'
import { t } from './lang'
import { Label } from '../fit'

/** Desenele paginilor de produs, în același marker ca restul. */

const Folder = ({ x, y, fill, seed, text, k = 1 }: { x: number; y: number; fill: string; seed: number; text?: string; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d={ink([[0, 8], [30, 6], [38, 18], [96, 18], [96, 70], [0, 72], [0, 8]], seed)} fill={fill} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
    {text && <Label x="48" y="54" textAnchor="middle" fontSize="17" max={88}>{text}</Label>}
  </g>
)

/** Harta pe niveluri: dosarele, apoi un dosar de aproape, apoi notițele. */
export function ZoomLevels() {
  const notes = [[t('Somn', 'Sleep'), 58, 52, HUE.yellow], [t('Atenție', 'Focus'), 232, 60, HUE.green], [t('Repetiție', 'Review'), 222, 154, HUE.violet], [t('De ce uităm', 'Forgetting'), 100, 140, HUE.blue]] as const
  return (
    <ol className="p-strip">
      <li>
        <Art box="0 0 300 200">
          <Line p={[[92, 80], [196, 62]]} color="#8fa4bb" /><Line p={[[96, 92], [150, 148]]} color="#8fa4bb" seed={3} /><Line p={[[208, 84], [168, 148]]} color="#8fa4bb" seed={5} />
          <Folder x={20} y={38} fill={HUE.yellow} seed={2} text={t('Rețete', 'Recipes')} /><Folder x={178} y={22} fill={HUE.blue} seed={4} text={t('Învățat', 'Learning')} /><Folder x={104} y={124} fill={HUE.green} seed={6} text={t('Călătorii', 'Travel')} />
        </Art>
        <b>{t('De departe', 'From afar')}</b><span>{t('Vezi dosarele și cum se leagă între ele.', 'You see the folders and how they connect.')}</span>
      </li>
      <li>
        <Art box="0 0 300 200">
          <path d={ink([[10, 18], [112, 16], [124, 32], [290, 32], [290, 190], [10, 192], [10, 18]], 8)} fill={HUE.blue} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" /><Label x="24" y="38" fontSize="17">{t('Învățat', 'Learning')}</Label>
          <Line p={[[104, 92], [196, 88]]} seed={2} /><Line p={[[100, 104], [140, 146]]} seed={4} />
          <Folder x={34} y={56} fill={HUE.white} seed={5} text={t('memorie', 'memory')} k={0.85} /><Folder x={182} y={52} fill={HUE.white} seed={7} text={t('chitară', 'guitar')} k={0.85} /><Folder x={116} y={118} fill={HUE.white} seed={9} text={t('limbi', 'languages')} k={0.85} />
        </Art>
        <b>{t('Mai aproape', 'Closer')}</b><span>{t('Un dosar se deschide și vezi ce e în el.', 'A folder opens and you see what’s inside.')}</span>
      </li>
      <li>
        <Art box="0 0 300 200">
          <Line p={[[100, 140], [58, 52]]} /><Line p={[[100, 140], [232, 60]]} seed={3} /><Line p={[[100, 140], [222, 154]]} seed={4} /><Line p={[[232, 60], [222, 154]]} seed={6} />
          {notes.map(([name, x, y, f], i) => <Bubble key={name} x={x} y={y} rx={name.length > 9 ? 62 : 50} ry={25} fill={f} text={name} seed={i + 3} size={17} />)}
        </Art>
        <b>{t('De aproape', 'Up close')}</b><span>{t('Vezi notițele, cu numele și legăturile lor.', 'You see the notes, with their names and links.')}</span>
      </li>
    </ol>
  )
}

/** `up`: eticheta sus, pentru foile peste care vine alta. */
const Paper = ({ x, y, kind, fill, turn, seed, up }: { x: number; y: number; kind: string; fill: string; turn: number; seed: number; up?: boolean }) => (
  <g transform={`rotate(${turn} ${x + 45} ${y + 56})`}>
    <path d={ink([[x, y], [x + 66, y], [x + 90, y + 24], [x + 90, y + 112], [x, y + 112], [x, y]], seed)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
    <path d={ink([[x + 66, y], [x + 66, y + 24], [x + 90, y + 24]], seed + 1)} fill="none" stroke="var(--ink)" strokeWidth="2" />
    {(up ? [48, 66, 84] : [44, 58, 72]).map((d, i) => <Line key={d} p={[[x + 12, y + d], [x + (i === 2 ? 54 : 76), y + d]]} color="#8fa4bb" width={2.4} seed={seed + i} />)}
    <path d={`M${x + 4} ${y + (up ? 10 : 84)}h72v20h-72Z`} fill={fill} /><Label x={x + 40} y={y + (up ? 26 : 100)} textAnchor="middle" fontSize="15">{kind}</Label>
  </g>
)

/** Documentele intră în stânga, iar în dreapta ies pagini legate între ele. */
export const DocsArt = () => (
  <Art>
    <Paper x={8} y={20} kind="PDF" fill={HUE.red} turn={-8} seed={2} up /><Paper x={46} y={74} kind="Word" fill={HUE.blue} turn={3} seed={5} up /><Paper x={14} y={134} kind={t('slide-uri', 'slides')} fill={HUE.yellow} turn={-4} seed={8} />
    <Arrow d="M152 128Q180 112 208 126" tip="M208 126l-14 -5M208 126l-11 10" />
    <Line p={[[280, 66], [334, 132]]} seed={3} /><Line p={[[280, 66], [252, 190]]} seed={5} /><Line p={[[334, 132], [314, 214]]} seed={7} />
    <Sheet x={232} y={18} w={96} h={82} lines={[0.9, 0.6]} title={t('Somn', 'Sleep')} seed={4} turn={3} />
    <Sheet x={292} y={106} w={96} h={82} lines={[0.8, 0.9]} title={t('Memorie', 'Memory')} seed={6} turn={-4} />
    <Sheet x={208} y={160} w={96} h={82} lines={[0.9, 0.5]} title={t('Atenție', 'Focus')} seed={9} turn={2} />
  </Art>
)

/** O notiță iese ca fișier de trimis mai departe. */
export const ExportArt = () => (
  <Art box="0 0 470 170">
    <Sheet x={14} y={18} w={126} h={136} lines={[0.9, 0.7, 0.85, 0.5]} title={t('Notiță', 'Note')} seed={4} turn={-3} />
    <Arrow d="M152 88Q174 76 196 86" tip="M196 86l-14 -5M196 86l-11 10" />
    <Paper x={204} y={30} kind="PDF" fill={HUE.red} turn={-7} seed={3} /><Paper x={286} y={26} kind="Word" fill={HUE.blue} turn={1} seed={6} /><Paper x={368} y={34} kind="HTML" fill={HUE.green} turn={9} seed={9} />
  </Art>
)

export const BringArt = () => (
  <Art box="0 0 300 170">
    <Paper x={46} y={16} kind="PDF" fill={HUE.red} turn={-9} seed={3} /><Paper x={112} y={10} kind="Word" fill={HUE.blue} turn={2} seed={6} /><Paper x={176} y={20} kind="CSV" fill={HUE.green} turn={10} seed={9} />
    <path d={ink([[24, 98], [276, 98], [262, 160], [38, 160], [24, 98]], 5)} fill="#e9cfa4" stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" /><Label x="150" y="137" textAnchor="middle" fontSize="20">{t('Surse', 'Sources')}</Label>
  </Art>
)
export const ChooseArt = () => (
  <Art box="0 0 300 170">
    <Box x={20} y={18} w={150} h={38} fill={HUE.yellow} text="Claude" seed={3} size={19} turn={-3} /><Box x={46} y={68} w={150} h={38} fill={HUE.blue} text="Codex" seed={5} size={19} turn={2} /><Box x={26} y={118} w={150} h={38} fill={HUE.green} text="Ollama" seed={7} size={19} turn={-1} />
    <path d={oval(240, 87, 34, 32, 4)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.6" /><path d="M224 88l12 13 24 -30" fill="none" stroke="var(--leaf)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  </Art>
)
export const ReadArt = () => (
  <Art box="0 0 300 170">
    <Sheet x={24} y={12} w={150} h={146} lines={[0.9, 0.7, 0.85, 0.5]} title={t('Somn', 'Sleep')} seed={4} turn={-3} />
    <path d="M38 138H104" stroke="var(--link)" strokeWidth="5" strokeLinecap="round" />
    <Line p={[[174, 60], [214, 46]]} /><Line p={[[174, 96], [214, 118]]} seed={4} />
    <Bubble x={250} y={42} rx={38} ry={20} fill={HUE.yellow} text={t('Atenție', 'Focus')} seed={3} size={15} /><Bubble x={250} y={124} rx={38} ry={20} fill={HUE.violet} text={t('Surse', 'Sources')} seed={6} size={15} />
  </Art>
)

/** O pătrățică din care telefonul citește adresa. E un desen, nu un cod adevărat. */
export function FakeQr() {
  const eye = (x: number, y: number) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`
  let s = 12345
  const dots: string[] = []
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    s = (s * 16807) % 2147483647
    const corner = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)
    if (!corner && s % 100 < 46) dots.push(`M${x} ${y}h1v1h-1z`)
  }
  return <svg className="p-qr" viewBox="0 0 21 21" role="img" aria-label={t('Desen cu un cod QR', 'Drawing of a QR code')}><path d={dots.join('') + eye(0, 0) + eye(14, 0) + eye(0, 14)} fill="#14243a" fillRule="evenodd" /></svg>
}

const Screen = ({ x, y, w, h, seed, fill = HUE.white }: { x: number; y: number; w: number; h: number; seed: number; fill?: string }) => <path d={ink([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], seed)} fill={fill} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />

/** Ce pleacă atunci când asistentul citește o notiță: doar ce a deschis. */
export function AwayStrip() {
  return (
    <ol className="p-strip">
      <li>
        <Art box="0 0 300 170">
          <Folder x={64} y={20} fill={HUE.yellow} seed={3} k={1.8} /><Label x="150" y="100" textAnchor="middle" fontSize="20">{t('notițele tale', 'your notes')}</Label>
        </Art>
        <b>{t('Stau la tine', 'They stay with you')}</b><span>{t('Sunt fișiere pe calculatorul tău. Thinkfold nu le trimite nicăieri.', 'They are files on your computer. Thinkfold doesn’t send them anywhere.')}</span>
      </li>
      <li>
        <Art box="0 0 300 170">
          <Screen x={46} y={14} w={208} h={130} seed={5} /><Line p={[[22, 156], [278, 156]]} width={3} />
          <Box x={68} y={36} w={164} h={38} fill={HUE.green} text="Thinkfold MCP" seed={6} size={17} /><Box x={68} y={92} w={164} h={36} fill={HUE.violet} text={t('asistentul', 'the assistant')} seed={8} size={18} />
          <Arrow d="M150 76V88" tip="l-6 -7M150 88l6 -7" />
        </Art>
        <b>{t('El caută și citește', 'It searches and reads')}</b><span>{t('Caută prin Thinkfold și deschide notițele de care are nevoie.', 'It searches through Thinkfold and opens the notes it needs.')}</span>
      </li>
      <li>
        <Art box="0 0 300 170">
          <path d="M84 126C44 130 36 80 78 76C76 36 138 24 160 56C190 34 238 52 226 84C272 86 270 134 224 128Z" fill={HUE.blue} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
          <Label x="152" y="102" textAnchor="middle" fontSize="19">{t('firma lui', 'its company')}</Label>
          <path d="M22 156C40 132 56 122 74 116" fill="none" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="1 9" />
        </Art>
        <b>{t('Textul citit ajunge la firma lui', 'What it reads goes to its company')}</b><span>{t('La fel ca restul conversației. Cu un model care rulează la tine, rămâne pe calculator.', 'Just like the rest of the chat. With a model that runs on your computer, it stays there.')}</span>
      </li>
    </ol>
  )
}
