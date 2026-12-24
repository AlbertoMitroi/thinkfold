import { Under } from '../ink'
import { t } from './lang'

/**
 * Creierul și foaia din capul primei pagini. La scroll, `site.js` amestecă numerele fiecărui `d` cu cele din `data-to`: foaia se îndoaie, creierul se face jumătate și iese simbolul.
 * De aceea cele două capete au exact aceleași comenzi. Capătul al doilea e desenul din `Sign` (`../ink.tsx`), în același pătrat de 64. Fără JavaScript sau cu mișcare redusă rămân despărțite.
 */
const SHAPE = {
  brain: ['M31.67 12.11C29.79 7.93 25.2 5.68 20.75 6.77C16.29 7.86 13.25 11.97 13.52 16.54C7.79 16.04 2.57 19.83 1.29 25.43C0.01 31.03 3.06 36.72 8.43 38.76C7.22 42.52 8.62 46.64 11.87 48.89C15.12 51.15 19.46 51.02 22.57 48.57C23.04 52.26 25.85 55.22 29.52 55.87C33.18 56.52 36.84 54.71 38.55 51.41C41.69 53.93 46.08 54.2 49.5 52.07C52.93 49.95 54.64 45.9 53.78 41.97C58.32 41.57 61.85 37.84 62 33.28C62.14 28.72 58.85 24.78 54.34 24.1C56.34 18.07 53.69 11.48 48.08 8.51C42.46 5.54 35.52 7.06 31.67 12.11Z', 'M34 16.2C34 11.12 29.97 6.96 24.89 6.8C19.81 6.65 15.53 10.55 15.22 15.62C11.62 15.84 8.46 18.11 7.1 21.45C5.73 24.79 6.4 28.62 8.82 31.3C6.09 33.82 5.11 37.71 6.3 41.22C7.49 44.74 10.64 47.22 14.34 47.56C14.85 50.7 16.7 53.47 19.41 55.15C22.11 56.83 25.42 57.25 28.46 56.31C30.31 55.74 32.15 55.16 34 54.59C34 51.06 34 47.53 34 44C34 41.67 34 39.33 34 37C34 34.67 34 32.33 34 30C34 27.67 34 25.33 34 23C34 20.73 34 18.47 34 16.2Z'],
  smile: ['M40.5 17.5L40.2 18.5C38 24.8 30 27.6 20.5 25.4', 'M26.49 24.8L26.49 26C26.49 30.87 21.13 33.84 17 31.26'],
  tail: ['M38.5 33C31 34 27 38.5 28 46', 'M23.58 31.26C20.94 32.9 19.34 35.79 19.34 38.89'],
  page: ['M10 2L10 62L52 62C53.1 62 54 61.1 54 60L54 16C49.33 11.33 44.67 6.67 40 2Z', 'M34 14.4L34 54.59L55.61 47.89C57.03 47.44 58 46.13 58 44.64L58 11.57C58 9.28 55.78 7.64 53.59 8.32Z'],
  flap: ['M40 2L40 16L54 16Z', 'M53.6 8.4L55.2 10.2L58 11.6Z'],
  crease: ['M32 4L32 60', 'M34 14.4L34 54.59'],
  l1: ['M18.5 28L44.5 28', 'M39.4 28.42L52.6 24.33'],
  l2: ['M18.5 38L38 38', 'M39.4 37.22L47.58 34.68'],
  l3: ['M18.5 48L41 48', 'M39.4 37.22L47.58 34.68'],
} as const
const Part = ({ of, ...rest }: { of: keyof typeof SHAPE; className?: string; fill?: string }) => <path d={SHAPE[of][0]} data-to={SHAPE[of][1]} {...rest} />

/** Creierul întreg, pentru un SVG care îl conține deja. */
export const Brain = () => <><path d={SHAPE.brain[0]} fill="#f3bd3d" /><path d={SHAPE.smile[0] + SHAPE.tail[0] + NOOK} fill="none" /></>
const NOOK = 'M50.5 29C46.5 31 46 35 48.5 38.5'

export function Meet() {
  return (
    <div className="meet" aria-hidden="true">
      <svg className="trail" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 46C5 26 9 14 15 14C27 14 32 96 45 96C60 96 72 4 86 4C92 4 96 16 100 30" vectorEffect="non-scaling-stroke" /></svg>
      <div className="piece paper">
        <svg viewBox="0 0 64 64">
          <path className="spark" d="M-3.5 3.5V13.5M-8.5 8.5H1.5M51 -1L54.5 -7" />
          <Part of="page" className="rim" fill="#fffefb" />
          <Part of="crease" className="crease" />
          <Part of="flap" className="flap" fill="#6fb9d8" />
          <Part of="l1" /><Part of="l2" /><Part of="l3" className="spare" />
        </svg>
        <p><span>{t('iei o foaie', 'take a sheet')}</span><span>{t('o îndoi', 'fold it')}</span></p>
      </div>
      <div className="piece thought">
        <svg viewBox="0 0 64 64">
          <Part of="brain" className="rim" fill="#f3bd3d" />
          <Part of="smile" className="crinkle" /><Part of="tail" className="crinkle" />
          <path className="nook" d={NOOK} />
        </svg>
        <p><span>{t('te gândești', 'you think')}</span></p>
      </div>
      <div className="name"><Under color="var(--sun)" seed={4} flat>thinkfold</Under></div>
    </div>
  )
}
