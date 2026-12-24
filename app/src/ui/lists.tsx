'use client'
import { lang, locale, pick, t } from '../core/lang'
import { ArrowDownWideNarrow, ArrowRight, Ellipsis, FileText, FolderPlus, ImagePlus, Pin, Spline } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { type Item, plain, written } from '../core/doc'
import { around, edgesOf } from '../core/graph'
import { type Dir, byName, dirLabel, dirOf, find, inDir, movable } from '../core/tree'
import { api, href } from './api'
import { Desk } from './desk'
import { Crumbs, DirCard, DirLink, DirMenu, Mark, NewDir, drag } from './dirs'
import { Rays, Under } from './ink'
import { NearMap, tint } from './links'
import { useFragment, useMod } from './look'
import { Bar, useCapture, useLayer } from './shell'
import { Start } from './settings'
import { Todo } from './todos'
import { ago, dayPath, isDay, label, today, useVault } from './vault'
import { rich } from './marks'

export function Preview({ it }: { it: Pick<Item, 'path' | 'mtime'> }) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'wait' | 'empty' | 'ok'>('wait')
  const { path, mtime } = it
  useEffect(() => {
    let live = true
    const el = ref.current!
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      seen.disconnect()
      void import('./board-preview').then((m) => m.preview({ path, mtime })).then((svg) => {
        if (!live) return
        el.replaceChildren(...(svg ? [svg] : []))
        setState(svg ? 'ok' : 'empty')
      })
    }, { rootMargin: '200px' })
    // Rama, nu desenul: cât planșa e goală, desenul e ascuns și n-ar mai fi văzut niciodată.
    seen.observe(el.parentElement!)
    return () => { live = false; seen.disconnect() }
  }, [path, mtime])
  return <div className={'preview ' + state}><div ref={ref} />{state === 'empty' && <span className="hint">{t('Încă goală', 'Still empty')}</span>}</div>
}

/** O notiță sau o planșă într-o listă. `where` arată dosarul în locul datei. */
export const Row = ({ it, where }: { it: Item; where?: boolean }) => (
  <li><Link href={href(it)} {...(movable(it.path) ? drag(it.path) : {})}><Mark it={it} size={20} /><span><b>{label(it)}</b><small>{it.excerpt || t('Goală', 'Empty')}</small></span><time>{(where && dirLabel(dirOf(it.path))) || ago(it.mtime)}</time></Link></li>
)

/** Notițele, pe dosare. După # stă un dosar (`#/Notes/Rețete`) sau o etichetă (`#vară`). */
export function NotesPage() {
  const { items, tree: root, ready } = useVault()
  const mark = useFragment()
  const path = mark.startsWith('/') ? mark.slice(1) : ''
  const dir = find(root, path)
  // Altă pagină începe de sus și fără filtrul dinainte.
  return ready && !dir ? <NoDir /> : <Shelf key={mark} d={dir ?? root} tag={path ? '' : mark} items={items} ready={ready} />
}

const NoDir = () => (
  <>
    <Bar><DirLink dir="">{t('Notițe', 'Notes')}</DirLink></Bar>
    <div className="page wide"><div className="empty"><Rays size={40} /><h1 className="mark">{t('Dosarul nu mai e aici', 'That folder is gone')}</h1><p>{t('A fost mutat, redenumit sau șters.', 'It was moved, renamed or deleted.')}</p><DirLink dir="" className="btn">{t('Vezi toate notițele', 'See all notes')}</DirLink></div></div>
  </>
)

function Shelf({ d, tag, items, ready }: { d: Dir; tag: string; items: Item[]; ready: boolean }) {
  const layer = useLayer()
  const mod = useMod()
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  // Într-un dosar, ordinea o dă numele. Ce stă liber se vede după dată.
  const [byDate, setByDate] = useState(!d.path)
  const query = plain(useDeferredValue(q).trim())
  /** Etichetele, cele mai folosite primele. `rețete` și `Rețete` sunt una singură. */
  const tags = useMemo(() => {
    const n = new Map<string, { name: string; n: number }>()
    for (const i of items) if (written(i)) for (const tag of i.tags) { const k = plain(tag); n.set(k, { name: n.get(k)?.name ?? tag, n: (n.get(k)?.n ?? 0) + 1 }) }
    return [...n].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0], locale()))
  }, [items])
  const on = plain(tag)
  const has = (i: Item) => i.tags.some((x) => { const k = plain(x); return k === on || k.startsWith(on + '/') })
  const everywhere = !!query || !!on
  // O etichetă adună și zilele în care a fost scrisă. Filtrul caută și în dosarele dinăuntru.
  const from = on ? items.filter((i) => written(i) && has(i)) : everywhere ? items.filter((i) => movable(i.path) && (d.path ? inDir(i.path, d.path) : i.kind === 'note')) : d.path ? d.items : [...items.filter((i) => i.pinned && dirOf(i.path)), ...d.items]
  const list = from
    .filter((n) => !query || plain([label(n), n.name, ...n.aliases, ...n.tags, n.excerpt].join(' ')).includes(query))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (byDate ? b.mtime - a.mtime : byName(a, b)))
  const dirs = everywhere ? [] : d.dirs
  const many = d.notes + d.boards
  return (
    <>
      <Bar>{d.path ? <><DirLink dir="">{t('Notițe', 'Notes')}</DirLink><Crumbs dir={dirOf(d.path)} /><i>/</i><b>{d.name}</b></> : <b>{t('Notițe', 'Notes')}</b>}</Bar>
      <div className="page wide">
        <header className="head">
          <h1 className="mark"><Under>{on ? '#' + (tags.find(([k]) => k === on)?.[1].name ?? tag) : d.path ? d.name : t('Notițe', 'Notes')}</Under></h1>
          {many > 0 && <input className="field" type="search" placeholder={d.path ? t('Filtrează în dosar', 'Filter this folder') : t('Filtrează', 'Filter')} aria-label={t('Filtrează notițele', 'Filter notes')} value={q} onChange={(e) => setQ(e.target.value)} />}
          {!on && <button className="btn soft" onClick={() => setAdding(true)}><FolderPlus size={18} aria-hidden="true" />{t('Dosar nou', 'New folder')}</button>}
          <button className="btn" onClick={() => layer('new')}>{t('Notiță nouă', 'New note')}</button>
          {d.path && <DirMenu d={d} icon={<Ellipsis size={20} />} />}
        </header>
        {!d.path && tags.length > 0 && (
          <nav className="tags" aria-label={t('Etichete', 'Tags')}>
            {on && <a href="#">{t('Toate notițele', 'All notes')}</a>}
            {tags.slice(0, 40).map(([k, tg]) => <a key={k} href={'#' + encodeURIComponent(tg.name)} aria-current={k === on ? 'true' : undefined}>#{tg.name}<small>{tg.n}</small></a>)}
          </nav>
        )}
        {dirs.length > 0 && <ul className="dirs">{dirs.map((c) => <DirCard key={c.path} d={c} />)}</ul>}
        {list.length > 1 && (
          <div className="sort">
            <p className="hint">{!d.path && !everywhere && dirs.length ? t('Fără dosar', 'No folder') : ''}</p>
            <button className="btn soft" aria-pressed={!byDate} onClick={() => setByDate(!byDate)}><ArrowDownWideNarrow size={17} aria-hidden="true" />{byDate ? t('Cele mai noi', 'Newest first') : t('După nume', 'By name')}</button>
          </div>
        )}
        <ul className="rows">{list.map((n) => <Row key={n.path} it={n} where={everywhere || (!d.path && !!dirOf(n.path))} />)}</ul>
        {ready && !list.length && !dirs.length && <div className="empty"><Rays size={40} /><p>{query ? t('Nu am găsit nimic aici. Ca să cauți în textul tuturor notițelor, apasă {mod}K.', 'Nothing found here. To search the text of all notes, press {mod}K.', { mod }) : on ? t('Nicio notiță cu eticheta asta.', 'No note has this tag.') : d.path ? t('Dosarul e gol. Creează o notiță aici sau trage una peste dosar.', 'This folder is empty. Create a note here or drag one onto the folder.') : t('Nicio notiță încă. Creează prima cu „Notiță nouă”.', 'No notes yet. Create your first with “New note”.')}</p></div>}
      </div>
      {adding && <NewDir inside={d.path} close={() => setAdding(false)} />}
    </>
  )
}

export function BoardsPage() {
  const { items, ready } = useVault()
  const layer = useLayer()
  const boards = items.filter((i) => i.kind === 'board')
  return (
    <>
      <Bar><b>{t('Planșe', 'Boards')}</b></Bar>
      <div className="page wide">
        <header className="head"><h1 className="mark"><Under color="var(--sun)">{t('Planșe', 'Boards')}</Under></h1><button className="btn" onClick={() => layer('new-board')}>{t('Planșă nouă', 'New board')}</button></header>
        <ul className="grid">
          {boards.map((b) => <li key={b.path}><Link href={href(b)} className="card" {...drag(b.path)}><Preview it={b} /><b>{b.name}</b><small>{dirLabel(dirOf(b.path)) || ago(b.mtime)}</small></Link></li>)}
        </ul>
        {ready && !boards.length && <div className="empty"><Rays size={40} /><p>{rich(t('Nicio planșă încă. Creează una de aici sau scrie <1/> într-o notiță.', 'No boards yet. Create one here, or type <1/> in a note.'), [() => <code>/{t('planșă', 'board')}</code>])}</p></div>}
      </div>
    </>
  )
}

const embedded = (it: Item, resolve: (t: string) => Item | undefined) =>
  it.links.map((l) => (/\.excalidraw$/i.test(l) ? resolve(l) : undefined)).find((b) => b?.kind === 'board')

export function HomePage() {
  const { items, ready, resolve, create, say, fail } = useVault()
  const router = useRouter()
  const layer = useLayer()
  const { text, change, save, busy } = useCapture()
  const file = useRef<HTMLInputElement>(null)
  const [day, setDay] = useState('')
  useEffect(() => setDay(today()), [])

  const mine = useMemo(() => items.filter((i) => written(i)), [items])
  const recent = mine.filter((i) => i.path !== dayPath(day) && !i.cal).slice(0, 4)
  const pinned = mine.filter((i) => i.pinned).slice(0, 8)
  const all = mine.flatMap((i) => i.todos.map((task) => ({ task, i })))
  const todos = all.slice(0, 6)
  const hub = useMemo(() => {
    const deg = new Map<string, number>()
    for (const e of edgesOf(mine, resolve)) for (const p of [e.a, e.b]) deg.set(p, (deg.get(p) ?? 0) + 1)
    const best = [...mine].sort((a, b) => (deg.get(b.path) ?? 0) - (deg.get(a.path) ?? 0))[0]
    return best && deg.get(best.path) ? best : null
  }, [mine, resolve])

  const picture = async (f: File | undefined) => {
    if (!f) return
    try {
      const { path } = await api.upload(f)
      await api.capture(today(), `![](${path})`)
      say(t('Imaginea e în pagina de azi.', 'The image is on today’s page.'))
    } catch (e) { fail(e) }
  }
  const name = text.trim().split('\n')[0].slice(0, 80)
  return (
    <>
      <Bar><b>{t('Acasă', 'Home')}</b></Bar>
      <div className="page home-page">
        <header className="hello">
          <div>
            <h1 className="mark">{rich(pick(lang())('Fă loc <1>gândurilor.</1>', 'Make room for <1>thoughts.</1>'), [(c) => <Under color="#6f9bff">{c}</Under>])}<Rays size={38} turn={38} /></h1>
            <p className="date">{day && label({ path: dayPath(day), name: day })}</p>
          </div>
          <Desk />
        </header>

        <form className="mind" onSubmit={(e) => { e.preventDefault(); void save() }}>
          <textarea rows={1} value={text} placeholder={t('Ce ai în cap?', 'What’s on your mind?')} aria-label={t('Ce ai în cap?', 'What’s on your mind?')} onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void save() } }} />
          <div>
            <button type="button" onClick={() => { if (!name) return layer('new'); change(''); void create('note', name) }}><FileText size={19} aria-hidden="true" />{t('Notiță', 'Note')}</button>
            <button type="button" onClick={() => { if (!name) return layer('new-board'); change(''); void create('board', name) }}><Spline size={19} aria-hidden="true" />{t('Planșă', 'Board')}</button>
            <button type="button" onClick={() => file.current!.click()}><ImagePlus size={19} aria-hidden="true" />{t('Imagine', 'Image')}</button>
            <button className="btn" disabled={!text.trim() || busy}>{t('Adaugă la azi', 'Add to today')}</button>
            <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/gif,image/webp,image/avif" onChange={(e) => { void picture(e.target.files?.[0]); e.target.value = '' }} />
          </div>
        </form>

        {pinned.length > 0 && <nav className="chips pinned" aria-label={t('Notițe fixate', 'Pinned notes')}>{pinned.map((i) => <Link key={i.path} href={href(i)} style={{ background: tint(i) }}><Pin size={15} aria-hidden="true" />{label(i)}</Link>)}</nav>}
        {ready && mine.length < 2 && <Start />}

        <div className="cols">
          <section>
            <h2 className="mark"><Rays color="var(--leaf)" turn={-40} size={26} /><Under color="var(--sun)">{t('Continuă de unde ai rămas', 'Pick up where you left off')}</Under></h2>
            {recent.map((i) => {
              const b = i.kind === 'board' ? i : embedded(i, resolve)
              const Icon = i.kind === 'note' ? FileText : Spline
              return (
                <Link key={i.path} href={href(i)} className="think">
                  <Icon size={24} strokeWidth={1.7} aria-hidden="true" />
                  <div><h3>{label(i)}</h3><small>{ago(i.mtime)}{isDay(i.path) ? '' : ` · ${i.kind === 'note' ? t('notiță', 'note') : t('planșă', 'board')}`}</small>{i.excerpt && <p>{i.excerpt}</p>}</div>
                  {b && <Preview it={b} />}
                </Link>
              )
            })}
            {ready && !recent.length && <p className="hint">{t('Aici apar ultimele notițe și planșe la care ai lucrat.', 'Your latest notes and boards show up here.')}</p>}
          </section>
          <aside>
            <section>
              <h2 className="mark"><Rays color="var(--marker)" turn={-40} size={26} /><Under color="var(--sun)">{t('De făcut', 'To do')}</Under></h2>
              {todos.length ? (
                <><ul className="todos">{todos.map(({ task, i }) => <Todo key={i.path + task.at + task.text} it={i} todo={task} from />)}</ul>
                  {all.length > todos.length && <Link className="more" href="/de-facut">{t('Toate cele {all}', 'All {all}', { all: all.length })} <ArrowRight size={16} aria-hidden="true" /></Link>}</>
              ) : <p className="hint">{rich(pick(lang())('Scrie <1/> la începutul unui rând, în orice notiță, și apare aici.', 'Type <1/> at the start of a line in any note and it shows up here.'), [() => <code>[ ]</code>])}</p>}
            </section>
            <section>
              <h2 className="mark"><Rays color="var(--leaf)" turn={-40} size={26} /><Under color="var(--sun)">{t('Legături de explorat', 'Links to explore')}</Under></h2>
              {hub ? <><NearMap path={hub.path} name={label(hub)} />{around(items, hub.path, 1).total > 0 && <button className="more" onClick={() => router.push('/harta')}>{t('Toată harta', 'The whole map')} <ArrowRight size={16} aria-hidden="true" /></button>}</>
                : <p className="hint">{rich(pick(lang())('Leagă două notițe cu <1/> și începe să se deseneze harta.', 'Link two notes with <1/> and the map starts to draw itself.'), [() => <code>[[</code>])}</p>}
            </section>
          </aside>
        </div>
      </div>
    </>
  )
}
