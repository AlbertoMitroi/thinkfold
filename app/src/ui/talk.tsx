'use client'
import { lang, locale, many, pick, t } from '../core/lang'
import { FilePlus2, MessagesSquare, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { nameOf, plain, splitDoc } from '../core/doc'
import { SOURCES, type Source, turnsOf } from '../core/talks'
import { api, href } from './api'
import { NotePage, useTitle } from './doc-page'
import { Rays, Under } from './ink'
import { useFragment } from './look'
import { Markdown } from './markdown'
import { Bring } from './settings'
import { Bar } from './shell'
import { ago, useVault } from './vault'
import { rich } from './marks'

const from = (s: string) => SOURCES[s as Source] ?? s
const day = (name: string) => name.match(/^(\d{4})-(\d{2})-(\d{2}) /)
const named = (name: string) => (day(name) ? name.slice(11) : name)
const when = (name: string) => { const d = day(name); return d ? new Date(+d[1], +d[2] - 1, +d[3]).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }) : '' }

export function TalksPage() {
  const { items, ready } = useVault()
  const at = useFragment()
  const [q, setQ] = useState('')
  const [max, setMax] = useState(60)
  const query = plain(useDeferredValue(q).trim())
  const all = useMemo(() => items.filter((i) => i.talk).sort((a, b) => b.name.localeCompare(a.name, locale())), [items])
  const groups = useMemo(() => {
    const n = new Map<string, number>()
    for (const i of all) for (const k of new Set([i.talk!.source, i.talk!.project])) if (k) n.set(k, (n.get(k) ?? 0) + 1)
    return [...n].sort((a, b) => Number(b[0] in SOURCES) - Number(a[0] in SOURCES) || b[1] - a[1]).slice(0, 24)
  }, [all])
  const list = all.filter((i) => (!at || i.talk!.source === at || i.talk!.project === at) && (!query || plain(i.name + ' ' + i.talk!.project + ' ' + i.excerpt).includes(query)))
  return (
    <>
      <Bar><b>{t('Conversații', 'Chats')}</b></Bar>
      <div className="page wide">
        <header className="head">
          <h1 className="mark"><Under color="var(--sun)">{t('Conversații', 'Chats')}</Under></h1>
          {all.length > 0 && <input className="field" type="search" placeholder={t('Filtrează', 'Filter')} aria-label={t('Filtrează conversațiile', 'Filter chats')} value={q} onChange={(e) => setQ(e.target.value)} />}
          {all.length > 0 && <Bring />}
        </header>
        {groups.length > 1 && <nav className="tags" aria-label={t('De unde vin', 'Where they come from')}>{at && <a href="#">{t('Toate', 'All')}</a>}{groups.map(([k, n]) => <a key={k} href={'#' + encodeURIComponent(k)} aria-current={k === at ? 'true' : undefined}>{from(k)}<small>{n}</small></a>)}</nav>}
        <ul className="rows">
          {list.slice(0, max).map((i) => (
            <li key={i.path}><Link href={href(i)}><MessagesSquare size={20} strokeWidth={1.7} aria-hidden="true" /><span><b>{named(i.name)}</b><small>{[from(i.talk!.source), i.talk!.project].filter(Boolean).join(' · ')}</small></span><time>{when(i.name) || ago(i.mtime)}</time></Link></li>
          ))}
        </ul>
        {list.length > max && <button className="btn soft all" onClick={() => setMax(max + 200)}>{t('Arată mai multe ({list} în total)', 'Show more ({list} total)', { list: list.length })}</button>}
        {ready && !list.length && (all.length ? <div className="empty"><Rays size={40} /><p>{t('Nimic cu textul ăsta.', 'Nothing with this text.')}</p></div> : (
          <div className="empty"><Rays size={40} /><p>{rich(pick(lang())('Aici apar conversațiile tale cu asistenții AI: ChatGPT, Claude, Codex. Pe cele din Claude Code și Codex le aduci direct din <1>Setări</1>. Pentru ChatGPT și Claude, descarcă exportul din aplicația lor și adu fișierul .zip.', 'Your chats with AI assistants show up here: ChatGPT, Claude, Codex. You can import Claude Code and Codex chats directly from <1>Settings</1>. For ChatGPT and Claude, download the export from their app and import the .zip file.'), [(c) => <Link className="link" href="/setari">{c}</Link>])}</p><Bring /></div>
        ))}
      </div>
    </>
  )
}

const Message = memo(function Message({ text, me, who, keep }: { text: string; me: boolean; who: string; keep(text: string): void }) {
  return (
    <article className={me ? 'said mine' : 'said'}>
      <header><b>{me ? t('Eu', 'Me') : who}</b><button className="link" onClick={() => keep(text)}><FilePlus2 size={15} aria-hidden="true" />{t('Salvează ca notiță', 'Save as note')}</button></header>
      <Markdown text={text} />
    </article>
  )
})

/** O conversație, ca dialog. E istorie, deci se citește; textul ei se poate schimba din „Deschide ca text”. */
export function TalkPage({ path }: { path: string }) {
  const { items, tick, create, say, fail, refresh } = useVault()
  const router = useRouter()
  const name = nameOf(path)
  const it = items.find((i) => i.path === path)
  const [text, setText] = useState<string | null | undefined>(undefined)
  const [edit, setEdit] = useState(false)
  const [max, setMax] = useState(40)
  useTitle(named(name))
  useEffect(() => { let live = true; api.read(path).then((d) => live && setText(d.text), () => live && setText(null)); return () => { live = false } }, [path, tick])
  const turns = useMemo(() => (text ? turnsOf(splitDoc(text, name).body) : []), [text, name])
  const keep = useMemo(() => (said: string) => {
    const first = said.split('\n').find((l) => l.trim()) ?? named(name)
    const title = first.replace(/[\\/:*?"<>|#^[\]`*_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '').slice(0, 60).trim() || t('Din conversație', 'From a chat')
    void create('note', title, t('{said}\n\nDin [[{name}|{name2}]].\n', '{said}\n\nFrom [[{name}|{name2}]].\n', { said, name, name2: named(name) }))
  }, [create, name])
  const trash = async () => {
    try {
      const { trashed } = await api.trash(path)
      router.push('/conversatii')
      await refresh()
      say(t('E la gunoi.', 'Moved to the trash.'), false, { label: t('Pune la loc', 'Restore'), run: () => void api.restore(trashed).then(refresh, fail) })
    } catch (e) { fail(e) }
  }
  if (edit || (text && !turns.length)) return <NotePage path={path} />
  return (
    <>
      <Bar actions={it && <button className="icon" aria-label={t('Mută la gunoi', 'Move to trash')} title={t('Mută la gunoi', 'Move to trash')} onClick={() => void trash()}><Trash2 size={19} /></button>}><Link href="/conversatii">{t('Conversații', 'Chats')}</Link><i>/</i><b>{named(name)}</b></Bar>
      <div className="page talk">
        {text === undefined ? <p className="hint wait">{t('Se deschide...', 'Opening...')}</p> : text === null ? <div className="empty"><Rays size={40} /><h1 className="mark">{t('Nu e nimic aici', 'Nothing here')}</h1><p>{t('Conversația a fost mutată sau ștearsă.', 'The chat was moved or deleted.')}</p><Link className="btn" href="/conversatii">{t('Vezi conversațiile', 'See chats')}</Link></div> : (
          <>
            <h1 className="mark"><Under color="var(--sun)">{named(name)}</Under></h1>
            <p className="hint">{[from(it?.talk?.source ?? ''), it?.talk?.project, when(name)].filter(Boolean).join(' · ')} · <button className="link" onClick={() => setEdit(true)}>{t('Deschide ca text', 'Open as text')}</button></p>
            {turns.slice(0, max).map((turn, i) => <Message key={i} text={turn.text} me={turn.who === 'eu'} who={from(it?.talk?.source ?? '')} keep={keep} />)}
            {turns.length > max && <button className="btn soft all" onClick={() => setMax(max + 80)}>{t('Arată mai multe mesaje ({turns} rămase)', 'Show more messages ({turns} left)', { turns: turns.length - max })}</button>}
          </>
        )}
      </div>
    </>
  )
}
