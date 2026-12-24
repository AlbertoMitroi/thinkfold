import type { Lang } from '../../../core/lang'
import { Link, id, lang, speak, t } from '../lang'
import { notFound } from 'next/navigation'
import { Torn, Under } from '../../ink'
import { Drawing } from '../art-continut'
import { type Article, SOURCES_OF, article, articles } from '../articles'
import { Site } from '../chrome'
import { Ld, organization, posting, trail } from '../ld'
import { meta } from '../pages'
import { Blocks, Rich } from '../rich'
import { day } from '../words'
import { rich } from '../../marks'

type Props = { params: Promise<{ slug: string }> }

/** Paginile articolelor într-o limbă: ce cere Next de la un `[slug]/page.tsx`. */
export function posts(l: Lang) {
  const at = async ({ params }: Props) => { const { slug } = await params; return articles(l).find((a) => a.slug === slug) ?? notFound() }
  return {
    generateStaticParams: () => articles(l).map(({ slug }) => ({ slug })),
    generateMetadata: async (props: Props) => {
      const a = await at(props)
      return meta(`/blog/${a.key}`, l, { openGraph: { type: 'article', publishedTime: a.date, modifiedTime: a.updated ?? a.date, authors: ['Thinkfold'] } })
    },
    Page: async (props: Props) => { const a = await at(props); speak(l); return <Post a={a} /> },
  }
}

export function Post({ a }: { a: Article }) {
  return (
    <Site here={'/blog/' + a.key}>
      <Ld of={[organization(), posting(a), trail('/blog/' + a.key)]} />
      <article>
        <section className="hero with-art">
          <div>
            <p className="crumb"><Link href="/blog">Blog</Link></p>
            <h1 className="mark">{a.title}</h1>
            <p className="by">Thinkfold, <time dateTime={a.date}>{day(a.date, lang())}</time></p>
          </div>
          <div className="hero-art"><Drawing of={a.key} /></div>
        </section>
        <Torn seed={a.slug.length} />
        <div className="paper">
          <div className="tale prose post">
            <p className="answer"><Rich>{a.answer}</Rich></p>
            <Blocks of={a.body} />
            <h2 id={id('surse')}>{t('Surse', 'Sources')}</h2>
            <ol className="refs">{SOURCES_OF(a, lang()).map((s) => <li key={s.id} id={s.id}>{s.by}, <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>, {s.where}</li>)}</ol>
          </div>
          <aside className="tale after">
            <h2 className="mark">{rich(t('Citește <1>mai departe</1>', 'Read <1>next</1>'), [(c) => <Under color="var(--leaf)">{c}</Under>])}</h2>
            <ul>{a.next.map((key) => { const n = article(key, lang())!; return <li key={key}><Link href={`/blog/${key}`}><b>{n.title}</b><span>{n.description}</span></Link></li> })}</ul>
          </aside>
        </div>
      </article>
    </Site>
  )
}
