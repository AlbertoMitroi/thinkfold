import type { ReactNode } from 'react'
import { ink, oval } from '../ink'
import { Arrow, Art, Box, Bubble, HUE, Line, Sheet } from './draw'
import { t } from './lang'
import { Label } from '../fit'

/** Desenele din capul paginilor și al articolelor. Toate au aceeași mână: tuș, hârtie și câteva culori. */
const Lock = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M16 40V24C16 -4 64 -4 64 24V40" fill="none" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" />
    <path d={ink([[2, 38], [78, 39], [77, 98], [4, 98], [2, 38]], 4)} fill="var(--sun)" stroke="var(--ink)" strokeWidth="2.8" strokeLinejoin="round" />
    <path d="M40 62a7 7 0 1 1 .1 0M40 64V80" fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
  </g>
)
const Check = ({ x, y, on = false }: { x: number; y: number; on?: boolean }) => (
  <g><path d={ink([[x, y], [x + 18, y], [x + 18, y + 18], [x, y + 18], [x, y]], x + y)} fill="#fff" stroke="var(--ink)" strokeWidth="2" />{on && <path d={`M${x + 3} ${y + 9}l6 7 13-18`} fill="none" stroke="var(--leaf)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}</g>
)
const Pen = ({ x, y, turn = 0 }: { x: number; y: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}><path d={ink([[0, 0], [10, -24], [10, -120], [-10, -120], [-10, -24], [0, 0]], 6)} fill="var(--marker)" stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" /><path d="M0 0L5 -12H-5Z" fill="var(--ink)" /><path d="M-10 -102H10" stroke="var(--ink)" strokeWidth="2" /></g>
)
const Envelope = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => (
  <g>
    <path d={ink([[x, y], [x + w, y + 2], [x + w - 2, y + h], [x + 2, y + h], [x, y]], 6)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
    <Line p={[[x + 2, y + h - 3], [x + w * 0.4, y + h * 0.48]]} seed={3} /><Line p={[[x + w - 4, y + h - 3], [x + w * 0.6, y + h * 0.48]]} seed={4} />
    <path d={ink([[x, y], [x + w / 2, y + h * 0.58], [x + w, y + 2]], 5)} fill={HUE.blue} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
  </g>
)

const Laptop = ({ x, y, k = 1, children }: { x: number; y: number; k?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d={ink([[0, 0], [154, 0], [153, 110], [1, 110], [0, 0]], 5)} fill={HUE.white} stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
    {children}
    <path d={ink([[-14, 114], [168, 114], [156, 128], [-2, 128], [-14, 114]], 4)} fill="#c6d3e0" stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
  </g>
)

const ART = {
  functii: () => (
    <Art>
      <Sheet x={18} y={36} w={170} h={196} lines={[0.95, 0.8, 0.9, 0.5]} title={t('Notiță', 'Note')} seed={5} turn={-4} />
      <Check x={44} y={166} on /><Check x={42} y={194} /><Line p={[[74, 176], [150, 172]]} color="#8fa4bb" width={2.6} /><Line p={[[72, 204], [134, 200]]} color="#8fa4bb" width={2.6} />
      <Box x={222} y={22} w={160} h={104} fill={HUE.white} seed={8} turn={3} /><Box x={238} y={42} w={52} h={32} fill={HUE.yellow} seed={2} turn={3} /><Box x={312} y={78} w={54} h={32} fill={HUE.green} seed={3} turn={3} />
      <Arrow d="M294 60Q328 54 338 72" tip="M338 72l-10 -5M338 72l5 -10" />
      <Line p={[[300, 200], [240, 172]]} seed={4} /><Line p={[[300, 200], [362, 168]]} seed={5} /><Line p={[[300, 200], [250, 238]]} seed={6} /><Line p={[[300, 200], [368, 230]]} seed={7} />
      <Bubble x={300} y={200} rx={42} ry={23} fill="#bcd8ff" text={t('idee', 'idea')} seed={7} size={19} />
      {([[238, 170, HUE.yellow], [364, 166, HUE.green], [246, 240, HUE.violet], [370, 232, HUE.red]] as const).map(([x, y, f], i) => <path key={i} d={oval(x, y, 21, 13, i + 3)} fill={f} stroke="var(--ink)" strokeWidth="2.2" />)}
    </Art>
  ),
  instalare: () => (
    <Art>
      <path d={ink([[14, 34], [186, 26], [190, 128], [92, 134], [58, 166], [62, 134], [18, 132], [14, 34]], 4)} fill={HUE.blue} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
      <Label x="34" y="68" fontSize="22" transform="rotate(-2 34 68)">{t('Instalează', 'Install')}</Label><Label x="34" y="96" fontSize="22" transform="rotate(-2 34 96)">Thinkfold.</Label><Line p={[[36, 114], [150, 109]]} color="#6d8fc4" width={2.6} />
      <path d={ink([[60, 178], [152, 174], [154, 214], [62, 216], [60, 178]], 6)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" /><Label x="72" y="203" fontSize="20">{t('gata!', 'done!')}</Label><path d="M130 206l8 9 18-28" fill="none" stroke="var(--leaf)" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
      <Arrow d="M196 150Q208 164 222 160" tip="M222 160l-12 -5M222 160l-9 10" />
      <Laptop x={236} y={78}><Sheet x={16} y={14} w={56} h={72} lines={[0.9, 0.7, 0.8]} seed={3} turn={-3} /><path d="M78 56Q90 48 98 54" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="1 6" /><path d={oval(116, 58, 15, 11, 5)} fill={HUE.yellow} stroke="var(--ink)" strokeWidth="2.2" /></Laptop>
    </Art>
  ),
  asistenti: () => (
    <Art>
      <path d={ink([[14, 22], [254, 14], [258, 74], [84, 80], [54, 104], [58, 80], [18, 80], [14, 22]], 5)} fill={HUE.blue} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" /><Label x="36" y="56" fontSize="20" transform="rotate(-1.5 36 56)">{t('Ce știu despre maia?', 'Sourdough notes?')}</Label>
      <Sheet x={24} y={134} w={104} h={104} lines={[0.9, 0.7, 0.85, 0.5]} seed={8} turn={-5} />
      <path d="M50 196H112V210H50Z" fill="var(--sun)" opacity=".55" transform="rotate(-5 76 186)" />
      <path d="M136 178C160 160 170 176 190 166" fill="none" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="1 9" />
      <path d={ink([[196, 116], [386, 110], [388, 206], [358, 206], [364, 234], [326, 208], [198, 212], [196, 116]], 7)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
      <Label x="214" y="146" fontSize="19">{t('Data viitoare,', 'Next time,')}</Label><Label x="214" y="170" fontSize="19">{t('mai puțină sare.', 'use less salt.')}</Label><Label x="214" y="197" fontSize="15.5" fill="var(--link)">{t('din „Pâine cu maia”', 'from “Sourdough”')}</Label>
      <g transform="translate(276 28) scale(.2)" stroke="var(--ink)" strokeWidth="12" strokeLinejoin="round"><path d="M505 22L182 178L206 292L252 206Z" fill="#6fb9d8" /><path d="M505 22L14 128L182 178Z" fill="#f3fbfe" /><path d="M505 22L252 206L404 300Z" fill="#d9f1fa" /></g>
    </Art>
  ),
  telefon: () => (
    <Art>
      <path d="M196 128C230 84 262 84 296 122M196 166C230 200 262 202 296 172" fill="none" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M198 147C230 142 262 144 294 148" fill="none" stroke="var(--link)" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 11" />
      <Laptop x={26} y={78}><Sheet x={16} y={14} w={56} h={72} lines={[0.9, 0.7, 0.8]} seed={3} turn={-3} /><Line p={[[84, 34], [128, 32]]} color="#8fa4bb" width={2.6} /><Line p={[[84, 50], [120, 48]]} color="#8fa4bb" width={2.6} seed={5} /><path d={oval(106, 72, 16, 11, 5)} fill={HUE.green} stroke="var(--ink)" strokeWidth="2.2" /></Laptop>
      <g transform="translate(300 66) rotate(4)"><path d={ink([[0, 8], [8, 0], [70, 0], [78, 8], [78, 142], [70, 150], [8, 150], [0, 142], [0, 8]], 6)} fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" /><path d="M7 14H71V136H7Z" fill={HUE.white} /><Line p={[[16, 30], [58, 29]]} width={3} /><Line p={[[16, 46], [62, 45]]} color="#8fa4bb" width={2.6} /><Line p={[[16, 60], [50, 59]]} color="#8fa4bb" width={2.6} seed={4} /><path d={oval(39, 98, 18, 13, 5)} fill={HUE.green} stroke="var(--ink)" strokeWidth="2.2" /></g>
      <Lock x={222} y={92} k={0.6} />
    </Art>
  ),
  firme: () => (
    <Art>
      <path d={ink([[232, 238], [232, 54], [352, 40], [352, 238], [232, 238]], 5)} fill="#cfe3ff" stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
      {[74, 112, 150].flatMap((y, r) => [252, 286, 320].map((x, i) => <path key={`${x}${y}`} d={ink([[x, y - i * 4], [x + 18, y - 2 - i * 4], [x + 18, y + 20 - i * 4], [x, y + 22 - i * 4], [x, y - i * 4]], r * 3 + i)} fill={(r + i) % 3 === 1 ? 'var(--sun)' : HUE.white} stroke="var(--ink)" strokeWidth="2" />))}
      <path d={ink([[280, 238], [280, 194], [306, 192], [306, 238]], 3)} fill="#e9cfa4" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" /><Line p={[[206, 239], [392, 238]]} seed={9} width={2.8} />
      <g transform="rotate(-4 118 140)"><path d={ink([[24, 46], [208, 46], [208, 236], [24, 236], [24, 46]], 7)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" /><Label x="42" y="80" fontSize="21">{t('Reguli IT', 'IT rules')}</Label><path d={ink([[42, 90], [128, 89]], 2)} stroke="var(--ink)" strokeWidth="2" fill="none" />
        {t(['folderul', 'telefonul', 'importul', 'scrierea'], ['folder', 'phone', 'import', 'writing']).map((w, i) => <g key={w}><Check x={44} y={104 + i * 34} on={i !== 1} /><Label x="78" y={120 + i * 34} fontSize="18">{w}</Label></g>)}</g>
      <Pen x={214} y={214} turn={32} />
    </Art>
  ),
  securitate: () => (
    <Art>
      <path d="M200 40L330 122H296V226H104V122H70Z" fill="#fff" opacity=".45" />
      <path d={ink([[60, 128], [200, 34], [342, 126]], 5)} fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Laptop x={118} y={108} k={1.05}>
        <path d={ink([[20, 30], [62, 30], [72, 42], [136, 42], [136, 98], [20, 98], [20, 30]], 6)} fill={HUE.yellow} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" /><Line p={[[36, 60], [104, 58]]} width={2.4} color="#a8620f" /><Line p={[[36, 76], [86, 75]]} width={2.4} color="#a8620f" seed={4} />
      </Laptop>
      <Lock x={246} y={164} k={0.72} />
      <Label x="24" y="58" fontSize="20" transform="rotate(-7 24 58)">{t('rămân aici', 'they stay here')}</Label><path d="M72 68Q92 82 112 118" fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="1 8" />
    </Art>
  ),
  comparatie: () => (
    <Art>
      <path d={ink([[192, 252], [194, 14], [208, 14], [210, 252]], 5)} fill="#e9cfa4" stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
      <g transform="rotate(-3 220 52)"><path d={ink([[120, 30], [312, 30], [346, 53], [312, 76], [120, 76], [120, 30]], 6)} fill={HUE.yellow} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" /><Label x="222" y="60" textAnchor="middle" fontSize="23">Thinkfold</Label></g>
      <g transform="rotate(3 180 116)"><path d={ink([[280, 94], [88, 94], [54, 117], [88, 140], [280, 140], [280, 94]], 7)} fill={HUE.violet} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" /><Label x="178" y="125" textAnchor="middle" fontSize="23">Obsidian</Label></g>
      <g transform="rotate(-2 220 180)"><path d={ink([[132, 158], [300, 158], [334, 181], [300, 204], [132, 204], [132, 158]], 8)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" /><Label x="224" y="188" textAnchor="middle" fontSize="23">Notion</Label></g>
      <Line p={[[96, 252], [320, 250]]} seed={9} width={2.6} /><path d="M128 250q4 -16 10 -20M136 250q0 -14 -8 -22M274 250q2 -14 10 -18M282 250q-2 -12 -8 -18" fill="none" stroke="var(--leaf)" strokeWidth="3" strokeLinecap="round" />
    </Art>
  ),
  intrebari: () => (
    <Art>
      {([[112, 76, 96, 56, HUE.blue, t('unde stau?', 'where is it?'), 3, 'M70 126L52 158L102 130'], [286, 112, 92, 52, HUE.yellow, t('cum plec?', 'can I leave?'), 5, 'M320 158L346 186L286 162'], [150, 198, 88, 46, HUE.green, t('cine vede?', 'who sees it?'), 8, 'M96 230L70 252L128 240']] as const).map(([x, y, rx, ry, f, t, s, tail]) => (
        <g key={t}><path d={oval(x, y, rx, ry, s)} fill={f} stroke="var(--ink)" strokeWidth="2.6" /><path d={tail} fill={f} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" /><Label x={x} y={y + 8} textAnchor="middle" fontSize="23">{t}</Label></g>
      ))}
    </Art>
  ),
  ajutor: () => (
    <Art>
      <path d={ink([[20, 48], [138, 22], [262, 50], [380, 24], [380, 206], [262, 234], [138, 206], [20, 234], [20, 48]], 4)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.8" strokeLinejoin="round" />
      <Line p={[[138, 22], [138, 206]]} seed={3} color="#b8c5d3" /><Line p={[[262, 50], [262, 234]]} seed={5} color="#b8c5d3" />
      <path d="M40 176q22 -20 44 0t44 0V198L40 218Z" fill="#bfe9ff" /><path d="M286 96l24 -40 18 26 14 -18 22 36q-40 14 -78 -4Z" fill="#a9dfb9" stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M58 92C96 60 124 96 158 122S214 176 252 146S300 150 326 172" fill="none" stroke="var(--red)" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 12" />
      <path d={oval(58, 92, 9, 9, 3)} fill="var(--link)" stroke="var(--ink)" strokeWidth="2" />
      <path d="M326 174V130" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" /><path d={ink([[326, 130], [364, 141], [326, 154]], 4)} fill="#f0705a" stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" />
      <Label x={t(58, 34)} y="66" fontSize="18">{t('ești aici', 'you are here')}</Label>
    </Art>
  ),
  despre: () => (
    <Art>
      <Sheet x={14} y={58} w={88} h={116} lines={[0.9, 0.7, 0.85, 0.5]} seed={6} turn={-3} />
      <Arrow d="M114 118Q130 108 146 116" tip="M146 116l-11 -5M146 116l-9 8" />
      <path d={ink([[160, 172], [160, 100], [200, 58], [240, 100], [240, 172], [160, 172]], 5)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" /><path d={ink([[160, 100], [240, 100]], 3)} stroke="var(--ink)" strokeWidth="2" fill="none" /><path d="M160 100L200 58L240 100Z" fill="#d8ecf7" /><Line p={[[160, 100], [200, 58], [240, 100]]} seed={5} /><path d="M200 62V170" stroke="var(--ink)" strokeWidth="1.8" strokeDasharray="6 7" />
      <Arrow d="M252 118Q268 108 282 114" tip="M282 114l-11 -4M282 114l-8 9" />
      <g transform="translate(286 66) scale(.22)" stroke="var(--ink)" strokeWidth="12" strokeLinejoin="round"><path d="M505 22L182 178L206 292L252 206Z" fill="#6fb9d8" /><path d="M505 22L14 128L182 178Z" fill="#f3fbfe" /><path d="M505 22L252 206L404 300Z" fill="#e6f6fd" /></g>
      <path d="M306 176C330 206 372 196 386 160" fill="none" stroke="var(--ink)" strokeWidth="2.8" strokeLinecap="round" strokeDasharray="1 10" />
      <Label x="58" y="206" textAnchor="middle" fontSize="18">{t('o foaie', 'a sheet')}</Label><Label x="200" y="206" textAnchor="middle" fontSize="18">{t('o îndoitură', 'a fold')}</Label><Label x="342" y="226" textAnchor="middle" fontSize="18">{t('zboară', 'it flies')}</Label>
    </Art>
  ),
  blog: () => (
    <Art>
      <path d={ink([[24, 66], [110, 44], [198, 66], [198, 226], [110, 206], [24, 226], [24, 66]], 5)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" /><path d={ink([[372, 66], [286, 44], [198, 66], [198, 226], [286, 206], [372, 226], [372, 66]], 7)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
      <Label x="46" y="96" fontSize={t(21, 17.5)} transform="rotate(-6 46 96)">{t('De ce uităm', 'Why we forget')}</Label>
      {[0, 1, 2, 3, 4].map((i) => <Line key={i} p={[[46, 122 + i * 18], [i === 4 ? 116 : 176, 112 + i * 18]]} seed={i + 2} color="#8fa4bb" width={2.6} />)}
      <Bubble x={286} y={92} rx={44} ry={22} fill={HUE.yellow} text={t('idee', 'idea')} seed={4} /><path d={oval(244, 152, 24, 15, 5)} fill={HUE.green} stroke="var(--ink)" strokeWidth="2.2" /><path d={oval(326, 156, 24, 15, 6)} fill={HUE.blue} stroke="var(--ink)" strokeWidth="2.2" /><Line p={[[272, 114], [250, 137]]} /><Line p={[[300, 114], [320, 141]]} seed={5} />
      <Pen x={176} y={170} turn={34} />
    </Art>
  ),
  contact: () => (
    <Art>
      <path d="M12 60C60 20 96 80 70 104S20 90 44 70S96 60 116 96" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 11" />
      <g transform="rotate(6 236 146)"><Envelope x={118} y={72} w={240} h={152} /></g>
      <path d={ink([[316, 74], [354, 78], [350, 124], [312, 120], [316, 74]], 4)} fill={HUE.red} stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" /><path d="M324 108l10 -20 8 22" fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </Art>
  ),
  reguli: () => (
    <Art>
      <Sheet x={96} y={18} w={190} h={222} lines={[0.95, 0.9, 0.7, 0.95, 0.85, 0.5]} title={t('Pe înțeles', 'Plain words')} seed={5} turn={-3} />
      <path d="M126 206C142 186 150 214 160 198S178 196 186 206S214 196 224 200" fill="none" stroke="var(--link)" strokeWidth="3" strokeLinecap="round" />
      <Pen x={234} y={204} turn={38} />
    </Art>
  ),
  'ce-e-al-doilea-creier': () => (
    <Art>
      <path d={oval(108, 126, 92, 82, 6)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.8" />
      <path d="M52 132C40 84 122 58 150 96S92 176 74 138S140 78 166 126S96 196 88 152S130 100 142 142S70 116 96 98S176 158 120 172" fill="none" stroke="var(--link)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <Label x="108" y="238" textAnchor="middle" fontSize="20">{t('în cap', 'in your head')}</Label>
      <Arrow d="M212 126Q232 112 254 124" tip="M254 124l-13 -5M254 124l-10 9" />
      <Box x={276} y={34} w={96} h={44} fill={HUE.yellow} text={t('o idee', 'an idea')} seed={3} turn={-3} /><Box x={284} y={100} w={92} h={44} fill={HUE.blue} text={t('o listă', 'a list')} seed={5} turn={2} /><Box x={274} y={166} w={98} h={44} fill={HUE.green} text={t('o schiță', 'a sketch')} seed={7} turn={-2} />
      <Line p={[[324, 80], [328, 98]]} /><Line p={[[328, 146], [324, 164]]} seed={4} />
      <Label x="324" y="238" textAnchor="middle" fontSize="20">{t('pe hârtie', 'on paper')}</Label>
    </Art>
  ),
  'de-ce-uitam': () => (
    <Art>
      <Line p={[[40, 20], [40, 214], [384, 214]]} seed={4} width={2.8} />
      <path d="M44 46C66 128 100 176 170 190S310 200 376 201" fill="none" stroke="#c92f22" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M106 48C122 92 148 114 190 122M190 48C216 78 248 92 286 96M286 48C314 62 346 70 376 72" fill="none" stroke="#1d8a4a" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M106 48V176M190 48V122M286 48V96" fill="none" stroke="#1d8a4a" strokeWidth="2.4" strokeDasharray="2 7" strokeLinecap="round" />
      <Label x="52" y="28" fontSize="17">{t('cât ții minte', 'memory')}</Label><Label x="346" y="238" fontSize="17">{t('timp', 'time')}</Label><Label x="206" y="38" fontSize="18" fill="#1d8a4a">{t('cu repetiții', 'with reviews')}</Label><Label x="248" y="186" fontSize="18" fill="#c92f22" max={142}>{t('fără repetiții', 'without reviews')}</Label>
    </Art>
  ),
  'zettelkasten-pe-intelesul-tuturor': () => (
    <Art>
      {([[96, 22, -4, '1/1', HUE.white], [128, 40, 2, '1/1a', HUE.yellow], [112, 66, -2, '1/2', HUE.white], [136, 92, 3, '2/1', HUE.blue]] as const).map(([x, y, r, t, f], i) => <g key={t} transform={`rotate(${r} ${x + 80} ${y + 50})`}><path d={ink([[x, y], [x + 168, y], [x + 168, y + 110], [x, y + 110], [x, y]], i + 3)} fill={f} stroke="var(--ink)" strokeWidth="2.3" strokeLinejoin="round" /><Label x={x + 12} y={y + 23} fontSize="18">{t}</Label></g>)}
      <path d={ink([[70, 142], [336, 142], [322, 240], [84, 240], [70, 142]], 8)} fill="#e9cfa4" stroke="var(--ink)" strokeWidth="2.8" strokeLinejoin="round" /><path d={ink([[160, 168], [246, 168], [246, 204], [160, 204], [160, 168]], 4)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.2" /><Label x="203" y="193" textAnchor="middle" fontSize="19">{t('fișe', 'cards')}</Label>
      <Arrow d="M300 58Q352 58 344 108Q340 124 318 122" tip="M318 122l11 -8M318 122l10 8" />
    </Art>
  ),
  'pagina-zilei': () => (
    <Art>
      <path d={ink([[78, 38], [322, 38], [322, 238], [78, 238], [78, 38]], 6)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.8" strokeLinejoin="round" /><path d={ink([[78, 38], [322, 38], [322, 88], [78, 88], [78, 38]], 5)} fill="#f0705a" stroke="var(--ink)" strokeWidth="2.8" strokeLinejoin="round" />
      {[118, 170, 230, 282].map((x) => <path key={x} d={`M${x} 50V22`} stroke="var(--ink)" strokeWidth="6" strokeLinecap="round" />)}
      <Label x="200" y="73" textAnchor="middle" fontSize="25" fill="#fff">{t('miercuri, 23', 'Wednesday 23')}</Label>
      <Check x={104} y={108} on /><Check x={104} y={140} /><Label x="136" y="124" fontSize="19">{t('sună la cabană', 'call the cabin')}</Label><Label x="136" y="156" fontSize="19">{t('pâine, mere', 'bread, apples')}</Label>
      <path d="M104 178H282V206H104Z" fill={HUE.yellow} /><Label x="110" y="198" fontSize="19">{t('idee: o hartă', 'idea: a map')}</Label>
      <Pen x={300} y={214} turn={28} />
    </Art>
  ),
  'gandit-prin-desen': () => (
    <Art>
      {([[14, 14], [208, 14], [14, 138], [208, 138]] as const).map(([x, y], i) => <path key={i} d={ink([[x, y], [x + 178, y], [x + 178, y + 108], [x, y + 108], [x, y]], i + 4)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />)}
      <Box x={30} y={48} w={36} h={28} fill={HUE.yellow} seed={2} /><Box x={86} y={48} w={36} h={28} fill={HUE.blue} seed={3} /><Box x={142} y={48} w={36} h={28} fill={HUE.green} seed={4} /><Arrow d="M69 62H82" tip="l-5 -5M82 62l-5 5" /><Arrow d="M125 62H138" tip="l-5 -5M138 62l-5 5" />
      <Line p={[[296, 64], [250, 44]]} /><Line p={[[296, 64], [346, 46]]} seed={3} /><Line p={[[296, 64], [300, 96]]} seed={4} /><path d={oval(296, 64, 20, 13, 3)} fill="#bcd8ff" stroke="var(--ink)" strokeWidth="2.2" /><path d={oval(248, 44, 14, 9, 4)} fill={HUE.yellow} stroke="var(--ink)" strokeWidth="2" /><path d={oval(348, 46, 14, 9, 5)} fill={HUE.green} stroke="var(--ink)" strokeWidth="2" /><path d={oval(300, 98, 14, 9, 6)} fill={HUE.violet} stroke="var(--ink)" strokeWidth="2" />
      <Line p={[[30, 194], [176, 194]]} seed={5} />{[48, 86, 142].map((x, i) => <path key={x} d={`M${x} 186V202`} stroke="var(--ink)" strokeWidth={i === 1 ? 6 : 3} strokeLinecap="round" />)}<Arrow d="M166 187L177 194L166 201" />
      <Line p={[[297, 150], [297, 236]]} seed={6} /><Line p={[[222, 192], [372, 192]]} seed={7} />{([[250, 170, 'var(--sun)'], [336, 164, 'var(--leaf)'], [262, 210, 'var(--marker)'], [348, 218, '#f0705a']] as const).map(([x, y, f]) => <path key={x} d={oval(x, y, 9, 9, 3)} fill={f} stroke="var(--ink)" strokeWidth="2" />)}
      <Label x="103" y="112" textAnchor="middle" fontSize="15">{t('pași', 'steps')}</Label><Label x="222" y="112" fontSize="15">{t('legături', 'links')}</Label><Label x="103" y="238" textAnchor="middle" fontSize="15">{t('timp', 'time')}</Label><Label x="222" y="238" fontSize="15">{t('alegere', 'choice')}</Label>
    </Art>
  ),
  'legaturi-in-loc-de-foldere': () => (
    <Art>
      {([[24, 34, 0], [52, 88, 1], [52, 142, 2], [80, 196, 3]] as const).map(([x, y, i]) => <g key={i}>{i > 0 && <Line p={[[x - 14, y - 26], [x - 14, y + 18], [x, y + 18]]} seed={i} />}<path d={ink([[x, y], [x + 24, y], [x + 32, y + 8], [x + 74, y + 8], [x + 74, y + 42], [x, y + 42], [x, y]], i + 3)} fill="#e9cfa4" stroke="var(--ink)" strokeWidth="2.3" strokeLinejoin="round" /></g>)}
      <Arrow d="M172 134Q188 122 206 132" tip="M206 132l-13 -5M206 132l-10 9" />
      {([[262, 58], [360, 84], [252, 160], [356, 186]] as const).map(([x, y], i) => <Line key={i} p={[[306, 122], [x, y]]} seed={i + 2} />)}<Line p={[[262, 58], [360, 84]]} seed={7} /><Line p={[[252, 160], [356, 186]]} seed={8} />
      <Bubble x={306} y={122} rx={44} ry={24} fill="#bcd8ff" text={t('somn', 'sleep')} seed={4} /><Bubble x={262} y={56} rx={t(40, 48)} ry={20} fill={HUE.yellow} text={t('uitare', 'forgetting')} seed={5} size={16} /><Bubble x={358} y={84} rx={36} ry={19} fill={HUE.green} text={t('sport', 'sport')} seed={6} size={16} /><Bubble x={252} y={164} rx={38} ry={19} fill={HUE.violet} text={t('cafea', 'coffee')} seed={7} size={16} /><Bubble x={352} y={190} rx={40} ry={20} fill={HUE.red} text={t('examen', 'exam')} seed={8} size={16} />
    </Art>
  ),
} satisfies Record<string, () => ReactNode>

export type ArtId = keyof typeof ART
export const Drawing = ({ of }: { of: ArtId }) => ART[of]()
