import type { ReactNode } from 'react'
import { ink, oval } from '../ink'
import { type ArtId, Drawing as Base } from './art'
import { Arrow, Art, Box, Bubble, HUE, Line, Sheet } from './draw'
import { t } from './lang'
import { Label } from '../fit'

/** Desenele articolelor noi. Aceeași mână ca în `art.tsx`. */
const NEW = {
  'ce-e-un-llm-wiki': () => (
    <Art>
      <Sheet x={16} y={54} w={86} h={112} lines={[0.9, 0.7, 0.85]} title="PDF" seed={4} turn={-6} /><Sheet x={38} y={86} w={86} h={112} lines={[0.85, 0.9, 0.6]} title="Word" seed={6} turn={3} />
      <Arrow d="M142 128Q158 114 180 122" tip="M180 122l-12 -6M180 122l-10 8" />
      <Line p={[[292, 62], [240, 140]]} seed={3} /><Line p={[[292, 62], [354, 148]]} seed={4} /><Line p={[[240, 140], [354, 148]]} seed={5} /><Line p={[[240, 140], [298, 214]]} seed={6} />
      <Bubble x={292} y={62} rx={54} ry={24} fill={HUE.yellow} text={t('chirie', 'rent')} seed={5} /><Bubble x={240} y={142} rx={52} ry={24} fill={HUE.blue} text={t('garanție', 'deposit')} seed={7} size={17} /><Bubble x={354} y={150} rx={38} ry={22} fill={HUE.green} text={t('chei', 'keys')} seed={8} /><Bubble x={300} y={214} rx={46} ry={22} fill={HUE.violet} text={t('predare', 'move-in')} seed={3} size={17} />
      <Label x="80" y="232" textAnchor="middle" fontSize="19">{t('documente', 'documents')}</Label><Label x="200" y="28" textAnchor="middle" fontSize="19">{t('un wiki', 'a wiki')}</Label>
    </Art>
  ),
  'mcp-pe-intelesul-tuturor': () => (
    <Art>
      <path d={ink([[12, 40], [150, 34], [152, 116], [70, 120], [44, 148], [46, 118], [14, 116], [12, 40]], 5)} fill={HUE.blue} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" /><Label x="30" y="72" fontSize="20">{t('ce știu', 'notes on')}</Label><Label x="30" y="98" fontSize="20" max={106}>{t('de maia?', 'sourdough?')}</Label>
      <Box x={164} y={136} w={74} h={46} fill={HUE.yellow} text="MCP" seed={4} />
      <Arrow d="M112 134Q130 164 160 162" tip="M160 162l-12 -6M160 162l-11 7" /><Arrow d="M242 160Q268 162 282 142" tip="M282 142l-13 4M282 142l-3 13" />
      <path d={ink([[262, 60], [304, 60], [314, 72], [388, 72], [386, 136], [262, 138], [262, 60]], 6)} fill="#e9cfa4" stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
      <Sheet x={286} y={90} w={74} h={96} lines={[0.9, 0.7, 0.85, 0.5]} seed={3} turn={3} />
      <path d={oval(200, 214, 40, 15, 4)} fill={HUE.green} stroke="var(--ink)" strokeWidth="2.2" /><Label x="200" y="220" textAnchor="middle" fontSize="16">{t('local', 'local')}</Label>
      <Label x="82" y="230" textAnchor="middle" fontSize="19">{t('asistent', 'assistant')}</Label><Label x="326" y="230" textAnchor="middle" fontSize="19">{t('notițele tale', 'your notes')}</Label>
    </Art>
  ),
  'notite-locale-sau-in-cloud': () => (
    <Art>
      <path d={ink([[24, 100], [164, 100], [163, 186], [25, 186], [24, 100]], 5)} fill={HUE.white} stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" /><path d={ink([[10, 190], [180, 190], [168, 204], [22, 204], [10, 190]], 4)} fill="#c6d3e0" stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
      <Sheet x={66} y={110} w={52} h={66} lines={[0.9, 0.7, 0.8]} seed={3} turn={-4} />
      <path d="M254 124C222 124 222 82 256 82C258 46 312 40 324 72C356 54 394 90 364 114C380 128 362 130 342 126Z" fill="#fff" stroke="var(--ink)" strokeWidth="2.8" strokeLinejoin="round" />
      <Sheet x={280} y={72} w={42} h={46} lines={[0.9, 0.7]} seed={8} turn={4} />
      <path d="M176 126C200 104 212 96 232 94M180 156C214 154 252 148 282 136" fill="none" stroke="var(--link)" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="1 11" />
      <Label x="96" y="236" textAnchor="middle" fontSize="20">{t('la tine', 'with you')}</Label><Label x="304" y="176" textAnchor="middle" fontSize="20">{t('la o firmă', 'with a company')}</Label>
    </Art>
  ),
} satisfies Record<string, () => ReactNode>

export type DrawingId = ArtId | keyof typeof NEW
export const Drawing = ({ of }: { of: DrawingId }) => (of in NEW ? NEW[of as keyof typeof NEW]() : <Base of={of as ArtId} />)
