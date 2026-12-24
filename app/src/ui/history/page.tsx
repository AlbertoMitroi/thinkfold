import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react'
import { Fragment } from 'react'
import { Plane, Rays, Torn, Under } from '../ink'
import { SiteFooter, SiteHeader } from '../site/chrome'
import { Ld, essay, organization, trail } from '../site/ld'
import { id, lang as pageLang } from '../site/lang'
import { Code, Start } from '../site/start'
import { Art } from './art'
import { SOURCES, type SourceId } from './sources'
import { type Step, history } from './text'

/** Linia punctată care leagă reperele. Se întinde pe înălțimea rândului. */
const Rail = ({ side }: { side: number }) => <svg className="rail" viewBox="0 0 56 100" preserveAspectRatio="none" aria-hidden="true"><path d={`M28 0C${side} 30 ${side} 70 28 100`} vectorEffect="non-scaling-stroke" /></svg>
const Hop = ({ d }: { d: string }) => <svg className="hop" viewBox="0 0 100 60" aria-hidden="true"><path d={d} /></svg>

function Heading({ title: [under, rest], color = 'var(--sun)', seed = 3 }: { title: [string, string]; color?: string; seed?: number }) {
  return <h2 className="mark"><Under color={color} seed={seed}>{under}</Under>{rest && ` ${rest}`}</h2>
}

function From({ ids }: { ids: readonly SourceId[] }) {
  return <p className="from">{ids.map((id, i) => <Fragment key={id}>{i > 0 && ', '}<a href={`#${id}`}>{SOURCES[id].title}</a></Fragment>)}</p>
}

function Moment({ step, side, more, today }: { step: Step; side: number; more: string; today: string }) {
  return (
    <li className="moment">
      <Rail side={side} /><i className="stop" />
      <p className="when">{step.when}</p>
      <div className="what">
        <h3>{step.who}</h3>
        <p className="work">{step.work}</p>
        <p>{step.short}</p>
        <a className="out" href={SOURCES[step.id].url} target="_blank" rel="noreferrer">{step.link}<ArrowUpRight size={17} aria-hidden="true" /></a>
        <details>
          <summary>{more}<ChevronDown size={17} aria-hidden="true" /></summary>
          <p>{step.more}</p>
          {step.also && <From ids={step.also} />}
          <p className="now"><b>{today}</b>{step.today}</p>
        </details>
      </div>
      <figure><Art of={step.id} />{step.note && <figcaption>{step.note}</figcaption>}</figure>
    </li>
  )
}

export default function History() {
  const lang = pageLang()
  const t = history(lang)
  return (
    <div className="landing story">
      <Ld of={[organization(), essay('/second-brain'), trail('/second-brain')]} />
      <SiteHeader here="/second-brain" />

      <main id={id('continut')}>
        <section className="hero">
          <h1 className="mark"><Rays size={56} turn={-62} />{t.hero.a}{' '}<br />{t.hero.b} <Under color="var(--sun)" seed={6}>{t.hero.under}</Under></h1>
          <p>{t.hero.sub}</p>
          <a className="go" href="#timeline">{t.hero.go}<ArrowRight size={20} aria-hidden="true" /></a>
          <div className="past" aria-hidden="true">
            <Art of="moss" spark={[26, 22, -30]} /><Hop d="M4 34C30 6 62 10 96 40" />
            <Art of="slips" spark={[268, 40, 24, 'var(--blue)']} /><Hop d="M4 24C34 62 66 56 96 26" />
            <Art of="bush" spark={[318, 38, 20]} /><Hop d="M4 40C28 14 52 26 64 38S86 48 96 34" />
            <Art of="net" />
            <div className="glide"><svg viewBox="0 0 180 90"><path d="M4 86C22 40 60 40 92 44S150 34 172 6" /></svg><Plane width={112} weight={9} /></div>
          </div>
        </section>

        <Torn seed={3} />
        <div className="paper">
          <div className="tale" id="timeline">
            <p className="aside">{t.intro}</p>
            {t.chapters.map((c, k) => (
              <section key={c.title[0]} className="chapter">
                <header>{k > 0 && <Rail side={-14} />}<Heading title={c.title} seed={k + 3} /><p>{c.text}</p></header>
                <ol>{c.steps.map((s, i) => <Moment key={s.id} step={s} side={i % 2 ? 48 : 8} more={t.more} today={t.today} />)}</ol>
              </section>
            ))}
          </div>

          <Torn seed={9} />
          <section className="tale">
            <Heading title={t.science.title} color="var(--marker)" />
            <p className="lead">{t.science.text}</p>
            <ul className="ideas">{t.science.items.map((s) => <li key={s.name}><small>{s.kind}</small><h3>{s.name}</h3><p>{s.text}</p><From ids={s.from} /></li>)}</ul>
            <p className="aside">{t.science.limit}</p>
          </section>

          <Torn seed={14} />
          <section className="tale">
            <Heading title={t.methods.title} color="var(--leaf)" seed={5} />
            <p className="lead">{t.methods.text}</p>
            <table className="methods">
              <thead><tr>{t.methods.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>{t.methods.rows.map((r) => <tr key={r.name}><th scope="row"><a href={`#${r.from}`}>{r.name}</a><small>{r.by}</small></th><td>{r.what}</td><td data-label={t.methods.head[2]}>{r.keep}</td></tr>)}</tbody>
            </table>
          </section>

          <Torn seed={17} />
          <section className="tale">
            <Heading title={t.questions.title} seed={8} />
            <dl className="asked">{t.questions.items.map((q) => <div key={q.q}><dt>{q.q}</dt><dd>{q.a}<From ids={q.from} /></dd></div>)}</dl>
          </section>
        </div>
        <div className="paper-end"><Torn seed={21} flip /></div>

        <section className="next">
          <div className="next-head"><Heading title={t.next.title} color="var(--sun)" /><svg viewBox="0 0 260 80" aria-hidden="true"><path d="M4 66C50 82 80 30 124 34S196 66 256 22" /></svg><Plane width={150} weight={8} /></div>
          <p className="lead">{t.next.view}</p>
          <ul>{t.next.items.map((b) => <li key={b.name}><h3>{b.name}</h3><p>{b.text}</p></li>)}</ul>
          <div className="close"><p>{t.next.place}</p><div className="doors"><Start /><Code /></div></div>
        </section>

        <Torn seed={27} />
        <div className="paper">
          <section className="tale">
            <Heading title={t.sources.title} color="var(--marker)" seed={4} />
            <p className="lead">{t.sources.text}</p>
            <ol className="cited">{(Object.keys(SOURCES) as SourceId[]).map((id) => { const s = SOURCES[id]; return <li key={id} id={id}>{s.by}, <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>, {s.where}</li> })}</ol>
          </section>
        </div>
      </main>
      <SiteFooter here="/second-brain" />
    </div>
  )
}
