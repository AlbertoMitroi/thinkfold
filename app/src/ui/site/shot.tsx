import { lang, t } from './lang'
import done from './shot-langs.json'
import shots from './shots.json'

/** Captură reală din aplicație, făcută de `node scripts/captura.mjs`, câte una pentru fiecare limbă. Cât lipsește poza, nu apare nimic. */
export type ShotId = 'aplicatia' | 'notita' | 'plansa' | 'harta' | 'harta-aproape' | 'surse' | 'azi' | 'cautare' | 'notare' | 'de-facut' | 'zile' | 'intunecat' | 'telefon'
const SIZES = shots as Partial<Record<ShotId, [number, number]>>
/** Folderul cu pozele. O limbă fără poze făcute le arată pe cele englezești. */
export const shotDir = () => `/capturi/${done.includes(lang()) ? lang() : 'en'}`
export const has = (id: ShotId) => id in SIZES

/** Cu `zoom`, un click deschide captura întreagă: pe telefon, micșorată, nu se citește. */
export function Shot({ of, alt, note, narrow, zoom }: { of: ShotId; alt: string; note?: string; narrow?: boolean; zoom?: boolean }) {
  const size = SIZES[of], src = `${shotDir()}/${of}`
  if (!size) return null
  const img = <img src={src + '.webp'} {...(size[0] > 1280 && { srcSet: `${src}-800.webp 800w, ${src}-1280.webp 1280w, ${src}.webp ${size[0]}w`, sizes: '(max-width: 620px) 130vw, (max-width: 1000px) 94vw, 720px' })} width={size[0]} height={size[1]} alt={alt} loading="lazy" decoding="async" />
  return (
    <figure className={narrow ? 'shot narrow' : size[0] > 2100 ? 'shot whole' : 'shot'}>
      {zoom ? <a href={src + '.webp'} target="_blank" aria-label={`${t('Deschide captura mare', 'Open the full screenshot')}: ${alt}`}>{img}</a> : img}
      {note && <figcaption>{note}</figcaption>}
    </figure>
  )
}
