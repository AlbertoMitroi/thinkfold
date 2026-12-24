import { Link, lang, t, to } from '../lang'
import { Under } from '../../ink'
import { Drawing } from '../art-continut'
import { type Article, TOPICS, articles, topic } from '../articles'
import { Intro, Site } from '../chrome'
import { Ld, itemList, organization, posting, trail, webpage } from '../ld'
import { anchor } from '../rich'
import { day } from '../words'

const COLORS = ['var(--sun)', 'var(--leaf)', 'var(--marker)']

export default function Blog() {
  const list = articles(lang()), topics = (Object.keys(TOPICS) as Article['topic'][]).map((key) => [key, topic(key, lang())] as const)
  return (
    <Site here="/blog">
      <Ld of={[organization(), { ...webpage('/blog', 'Blog'), blogPost: list.map(posting) }, itemList(list.map((a) => '/blog/' + a.key)), trail('/blog')]} />
      <Intro title={t('Despre notițe, _memorie_ și idei', 'On notes, _memory_ and ideas')} seed={7} art={<Drawing of="blog" />} text={t('Articole scurte despre notițe, memorie și asistenți AI. Fiecare începe cu răspunsul și se termină cu sursele.', 'Short articles about notes, memory and AI assistants. Each one starts with the answer and ends with its sources.')} />
      <div className="paper">
        <div className="tale posts">
          <nav className="topics" aria-label={t('Teme', 'Topics')}><ul>{topics.map(([id, name]) => <li key={id}><a href={`#${anchor(name)}`}>{name}</a></li>)}<li><a href={to('/blog') + '/rss.xml'}>RSS</a></li></ul></nav>
          {topics.map(([id, name], i) => (
            <section key={id}>
              <h2 className="mark" id={anchor(name)}><Under color={COLORS[i]} seed={i + 4}>{name}</Under></h2>
              <ul className="cards">
                {list.filter((a) => a.topic === id).map((a) => (
                  <li key={a.slug}>
                    <div aria-hidden="true"><Drawing of={a.key} /></div>
                    <h3><Link href={`/blog/${a.key}`}>{a.title}</Link></h3>
                    <p>{a.description}</p>
                    <time dateTime={a.date}>{day(a.date, lang())}</time>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </Site>
  )
}
