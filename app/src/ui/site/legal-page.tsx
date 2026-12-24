import { rich } from '../marks'
import { Fragment } from 'react'
import { Drawing } from './art'
import { Intro, Site } from './chrome'
import { Link, lang, t } from './lang'
import { Ld, organization, trail, webpage } from './ld'
import { find } from './pages'
import { Blocks, type Block, anchor } from './rich'
import { day } from './words'

/** O pagină de reguli: cuprins în stânga, text în dreapta. */
export function Legal({ path, title, text, body }: { path: string; title: string; text: string; body: Block[] }) {
  return (
    <Site here={path} close={false}>
      <Ld of={[organization(), webpage(path), trail(path)]} />
      <Intro title={title} seed={7} art={<Drawing of="reguli" />} text={text} />
      <div className="paper">
        <div className="tale guide">
          <nav className="toc" aria-label={t('Pe pagina asta', 'On this page')}><p>{t('Pe pagina asta', 'On this page')}</p><ul>{body.flatMap((b) => (typeof b === 'object' && 'h' in b ? [b] : [])).map((b) => <li key={b.h}><a href={`#${anchor(b.anchor ?? b.h)}`}>{b.h}</a></li>)}</ul></nav>
          <div className="prose">
            <p className="hint">{rich(t('Versiunea din <1/>.', 'Version of <1/>.'), [() => <time dateTime={find(path, lang()).date}>{day(find(path, lang()).date, lang())}</time>])}</p>
            <Blocks of={body} />
            <p>{t('Vezi și', 'See also')}: {(['/securitate', '/confidentialitate', '/licenta', '/contact'] as const).map((key, i) => <Fragment key={key}>{i > 0 && ', '}<Link href={key}>{find(key, lang()).name}</Link></Fragment>)}.</p>
          </div>
        </div>
      </div>
    </Site>
  )
}
