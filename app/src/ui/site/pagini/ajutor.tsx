import { Link, id, lang, t } from '../lang'
import { Drawing } from '../art'
import { Closing, Intro, Site } from '../chrome'
import { Command } from '../copy'
import { HELP } from '../help'
import { Ld, organization, trail, webpage } from '../ld'
import { Cards, Table } from '../piese'
import { Blocks, Rich } from '../rich'
import { Code, Start } from '../start'

const START = () => [
  { name: t('Vreau să-l instalez', 'I want to install it'), tint: 'yellow' as const, text: <p>{t(<><Link href="/instalare">Un mesaj sau două comenzi</Link>, cu ce vezi la fiecare pas.</>, <><Link href="/instalare">One message or two commands</Link>, with what you see at each step.</>)}</p> },
  { name: t('Ceva nu merge', 'Something is not working'), tint: 'red' as const, text: <p>{t(<><a href={`#${id('probleme')}`}>Problemele des întâlnite</a> și ce faci cu fiecare.</>, <><a href={`#${id('probleme')}`}>Common problems</a> and what to do about each.</>)}</p> },
  { name: t('Vreau o comandă', 'I need a command'), tint: 'blue' as const, text: <p>{t(<><a href={`#${id('comenzi')}`}>Toate comenzile din terminal</a>, într-un tabel.</>, <><a href={`#${id('comenzi')}`}>All terminal commands</a>, in one table.</>)}</p> },
]

export default function Help() {
  return (
    <Site here="/ajutor" close={false}>
      <Ld of={[organization(), webpage('/ajutor'), trail('/ajutor')]} />
      <Intro title={t('Cum _folosești_ Thinkfold', 'How to _use_ Thinkfold')} seed={4} art={<Drawing of="ajutor" />} text={t('Pornești în patru pași: instalezi, apeși Nou, scrii și legi. Restul îl înveți când ai nevoie de el.', 'Four steps get you going: install, press New, write and link. You learn the rest when you need it.')} />
      <div className="paper">
        <div className="p-start"><Cards level={2} list={START()} /></div>
        <div className="tale guide">
          <nav className="toc short" aria-label={t('Pe pagina asta', 'On this page')}><p>{t('Pe pagina asta', 'On this page')}</p><ul>{HELP(lang()).map((x) => <li key={x.id}><a href={`#${x.id}`}>{x.name}</a></li>)}</ul></nav>
          <div className="prose p-guide">
            {HELP(lang()).map((x) => (
              <section key={x.id} id={x.id}>
                <h2>{x.title}</h2>
                <Blocks of={x.body} />
                {x.table && <Table label={x.title} head={x.table.head} rows={x.table.rows.map(([a, b]) => [
                  // O comandă se copiază dintr-un click, o scurtătură doar se citește.
                  a.startsWith('thinkfold') ? <Command key="a" text={a} /> : a.split(t(' sau ', ' or ')).map((k, i) => <span key={k}>{i > 0 && t(' sau ', ' or ')}<code>{k}</code></span>),
                  <Rich key="b">{b}</Rich>,
                ])} />}
              </section>
            ))}
          </div>
        </div>
      </div>
      <Closing title={t('Tot _nu merge?_', 'Still _not working?_')}><p>{t('Scrie-ne ce ai făcut și ce s-a întâmplat, fără să pui în mesaj notițele tale.', 'Tell us what you did and what happened, without putting your notes in the message.')}</p><p className="doors"><Link href="/contact" className="btn ink">Contact</Link><Code /></p></Closing>
    </Site>
  )
}
