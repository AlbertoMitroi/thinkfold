'use client'
import { ChevronLeft, ChevronRight, Copy, Ellipsis, FolderInput, Pin, PinOff, Printer, Trash2 } from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { between } from '../core/calendar'
import { type Kind, nameOf, nameProblem, splitDoc } from '../core/doc'
import { lang, pick, t } from '../core/lang'
import { dirOf, movable } from '../core/tree'
import { api, href } from './api'
import { DayEntries, EntryStrip } from './calendar/entries'
import { Crumbs, DirLink, MoveTo, dirHref } from './dirs'
import { Export, usePrintKey } from './export'
import { Rays, Under } from './ink'
import { DayLink, LinkChips, LinksPanel, NearMap } from './links'
import type { SaveState } from './session'
import { Bar } from './shell'
import { type OpenDocument, useDocument } from './use-document'
import { SourcePage } from './sources'
import { TalkPage } from './talk'
import { isDay, isSource, isTalk, label, shift, today, useVault } from './vault'

const Wait = () => <p className="hint wait">{t('Se deschide...', 'Opening...')}</p>
const Editor = dynamic(() => import('./editor'), { ssr: false, loading: Wait })
const Board = dynamic(() => import('./board'), { ssr: false, loading: Wait })

const saved = (state: SaveState) => ({ saved: t('Salvat', 'Saved'), dirty: t('Se salvează...', 'Saving...'), saving: t('Se salvează...', 'Saving...'), offline: t('Încă nesalvat, îl ținem în browser', 'Not saved yet, kept in this browser'), conflict: t('Două variante', 'Two versions') })[state]

function Menu({ path, d }: { path: string; d: OpenDocument }) {
  const { items, say, fail, refresh } = useVault()
  const router = useRouter()
  const box = useRef<HTMLDetailsElement>(null)
  const kind: Kind = path.endsWith('.md') ? 'note' : 'board'
  useEffect(() => {
    const away = (e: Event) => { if (box.current?.open && !box.current.contains(e.target as Node)) box.current.open = false }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [])
  const trash = async () => {
    const out = await d.settle(() => api.trash(path))
    if (!out) return
    say(t('E la gunoi.', 'Moved to the trash.'), false, { label: t('Pune la loc', 'Restore'), run: () => void api.restore(out.trashed).then(async (b) => { await refresh(); router.push(href({ kind, path: b.path })) }, fail) })
    router.push(dirOf(path) ? dirHref(dirOf(path)) : kind === 'note' ? '/notite' : '/planse')
    void refresh()
  }
  const [moving, setMoving] = useState(false)
  const pinned = items.find((i) => i.path === path)?.pinned
  const flush = async () => { d.pull.current?.(); await d.session.current?.flush() }
  const go = (job: () => Promise<unknown>) => () => { box.current!.open = false; void job().catch(fail) }
  const pin = go(async () => { await flush(); await api.pin(path, !pinned); await refresh(); say(pinned ? t('Nu mai e fixată.', 'Unpinned.') : t('Fixată: apare prima în Notițe și pe Acasă.', 'Pinned: it shows first in Notes and on Home.')) })
  const [out, setOut] = useState(false)
  const paper = { path, title: label({ path, name: nameOf(path) }), flush }
  usePrintKey(paper)
  return (
    <>
    <details className="menu" ref={box} onKeyDown={(e) => { if (e.key === 'Escape') { box.current!.open = false; box.current!.querySelector('summary')!.focus() } }}>
      <summary className="icon" aria-label={t('Mai multe', 'More')}><Ellipsis size={20} /></summary>
      <div>
        <button onClick={() => { void navigator.clipboard.writeText(`[[${nameOf(path)}${kind === 'board' ? '.excalidraw' : ''}]]`).then(() => say(t('Legătura e copiată.', 'Link copied.'))); box.current!.open = false }}><Copy size={17} aria-hidden="true" />{t('Copiază legătura', 'Copy link')}</button>
        {kind === 'note' && <button onClick={pin}>{pinned ? <PinOff size={17} aria-hidden="true" /> : <Pin size={17} aria-hidden="true" />}{pinned ? t('Nu mai fixa', 'Unpin') : t('Fixează', 'Pin')}</button>}
        {movable(path) && <button onClick={() => { box.current!.open = false; setMoving(true) }}><FolderInput size={17} aria-hidden="true" />{t('Mută în dosar', 'Move to folder')}</button>}
        <button onClick={() => { box.current!.open = false; setOut(true) }}><Printer size={17} aria-hidden="true" />{t('Tipărește și exportă', 'Print and export')}</button>
        <button className="danger" onClick={trash}><Trash2 size={17} aria-hidden="true" />{t('Mută la gunoi', 'Move to trash')}</button>
      </div>
    </details>
    {moving && <MoveTo path={path} close={() => setMoving(false)} />}
    {out && <Export {...paper} close={() => setOut(false)} />}
    </>
  )
}

function Title({ path, d }: { path: string; d: OpenDocument }) {
  const { say, refresh } = useVault()
  const router = useRouter()
  const name = nameOf(path)
  const [text, setText] = useState(name)
  const bad = text.trim() !== name ? nameProblem(text) : null
  const busy = useRef(false)
  const save = async () => {
    const next = text.trim()
    if (busy.current || next === name) return setText(name)
    if (bad) { say(bad, true); return setText(name) }
    busy.current = true
    const out = await d.settle(() => api.rename(path, next))
    busy.current = false
    if (!out) return setText(name)
    if (out.left?.length) say(t(`Legăturile vechi au rămas în: ${out.left.join(', ')}. Nu am putut scrie acolo.`, `The old links are still in: ${out.left.join(', ')}. I couldn’t write there.`), true)
    else if (out.changed) say(out.changed === 1 ? t('Am actualizat legătura dintr-un fișier.', 'Updated the link in one file.') : t(`Am actualizat legăturile din ${out.changed} fișiere.`, `Updated the links in ${out.changed} files.`))
    await refresh()
    router.replace(href({ kind: path.endsWith('.md') ? 'note' : 'board', path: out.path }))
  }
  return (
    <textarea className="title" rows={1} value={text} aria-label={t('Titlu', 'Title')} aria-invalid={!!bad} spellCheck={false}
      onChange={(e) => setText(e.target.value.replace(/\n/g, ' '))} onBlur={save}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); document.querySelector<HTMLElement>('.editor .ProseMirror')?.focus() }
        if (e.key === 'Escape') { setText(name); requestAnimationFrame(() => (document.activeElement as HTMLElement)?.blur()) }
      }} />
  )
}

function Conflict({ d, kind, name }: { d: OpenDocument; kind: Kind; name: string }) {
  if (d.state !== 'conflict') return null
  return (
    <div className="notice" role="alert">
      <p>{d.gone ? t('Fișierul nu mai e pe disc, dar textul tău e aici.', 'The file is no longer on disk, but your text is here.') : t('Fișierul s-a schimbat în altă parte cât scriai aici.', 'The file changed somewhere else while you were writing here.')}</p>
      {!d.gone && <button className="btn" onClick={() => void d.keepBoth(kind, name)}>{t('Păstrează-le pe amândouă', 'Keep both')}</button>}
      <button className={d.gone ? 'btn' : 'btn soft'} onClick={() => void d.session.current?.keepMine()}>{d.gone ? t('Salvează-l din nou', 'Save it again') : t('Păstrează doar varianta mea', 'Keep only my version')}</button>
    </div>
  )
}

function Other({ d, back }: { d: Pick<OpenDocument, 'status'>; back: ReactNode }) {
  if (d.status === 'loading') return <Wait />
  return (
    <div className="empty">
      <Rays size={40} />
      <h1 className="mark">{d.status === 'missing' ? t('Nu e nimic aici', 'Nothing here') : t('Serverul nu răspunde', 'The server isn’t responding')}</h1>
      <p>{d.status === 'missing' ? t('Fișierul a fost mutat, redenumit sau șters.', 'The file was moved, renamed or deleted.') : t('Pornește din nou Thinkfold. Pagina se reîncarcă singură.', 'Start Thinkfold again. The page reloads on its own.')}</p>
      {back}
    </div>
  )
}

/** Fișierul din adresa paginii. */
export function Opened({ kind }: { kind: Kind }) {
  const path = (useParams<{ path: string[] }>().path ?? []).map(decodeURIComponent).join('/').normalize('NFC')
  return kind === 'board' ? <BoardPage key={path} path={path} /> : isTalk(path) ? <TalkPage key={path} path={path} /> : isSource(path) ? <SourcePage key={path} path={path} /> : <NotePage key={path} path={path} />
}

/** Numele filei din browser. */
export function useTitle(name: string) {
  useEffect(() => {
    // Cât se tipărește, titlul rămâne numele fișierului propus pentru PDF.
    const set = () => { const now = document.documentElement.dataset.printing ?? `${name} · Thinkfold`; if (document.title !== now) document.title = now }
    set()
    // Next își pune titlul paginii puțin mai târziu.
    const o = new MutationObserver(set)
    o.observe(document.head, { childList: true, subtree: true, characterData: true })
    return () => o.disconnect()
  }, [name])
}

/** Ziua săptămânii, apoi data: dacă nu încap pe un rând, se despart doar între ele. */
function DayTitle({ text }: { text: string }) {
  const cut = text.lastIndexOf(', ') + 1
  return <h1 className="title day">{cut > 0 && <><span>{text.slice(0, cut)}</span> </>}<span>{text.slice(cut).trim()}</span></h1>
}

function Tags({ path }: { path: string }) {
  const tags = useVault().items.find((i) => i.path === path)?.tags
  if (!tags?.length) return null
  return <nav className="tags" aria-label={t('Etichete', 'Tags')}>{tags.map((tag) => <Link key={tag} href={'/notite#' + encodeURIComponent(tag)}>#{tag}</Link>)}</nav>
}

export function NotePage({ path }: { path: string }) {
  const day = isDay(path)
  const d = useDocument(path, day)
  const name = nameOf(path)
  useTitle(label({ path, name }))
  const head = useRef('')
  const parts = d.doc && splitDoc(d.doc.text, name)
  if (parts) head.current = parts.head
  const { items } = useVault()
  const entry = items.find((i) => i.path === path && i.cal)
  // Pe o zi cu ceva în calendar nu sare cursorul în text: pe telefon tastatura ar acoperi ce ai de bifat.
  const busy = day && between(items, name, name, today()).length > 0
  return (
    <>
      <Bar actions={<Menu path={path} d={d} />}>
        <Link href={day || entry ? '/zile' : '/notite'}>{day || entry ? t('Calendar', 'Calendar') : t('Notițe', 'Notes')}</Link><Crumbs dir={dirOf(path)} /><i>/</i><b>{label({ path, name })}</b>
        {d.status === 'ready' && (d.session.current?.base || d.state !== 'saved') && <span className={'saved ' + d.state} role="status">{saved(d.state)}</span>}
      </Bar>
      <div className="with-panel">
        <article className="page">
          {parts ? (
            <>
              <Conflict d={d} kind="note" name={name} />
              <div className="title-row">
                <Under color="var(--marker)" seed={name.length}>
                  {day ? <DayTitle text={name === today() ? t(`Azi, ${label({ path, name }).toLowerCase()}`, `Today, ${label({ path, name })}`) : label({ path, name })} /> : <Title path={path} d={d} />}
                </Under>
                <Rays color="var(--ink)" turn={42} size={34} />
                {day && <nav className="turn" aria-label={t('Alte zile', 'Other days')}>{([[-1, t('Ziua dinainte', 'Previous day'), ChevronLeft], [1, t('Ziua următoare', 'Next day'), ChevronRight]] as const).map(([by, text, Icon]) => <DayLink key={by} className="icon" day={shift(name, by)} aria-label={text} title={text}><Icon size={22} /></DayLink>)}</nav>}
              </div>
              <Tags path={path} />
              {day && <DayEntries day={name} />}
              {entry && <EntryStrip it={entry} />}
              <Editor key={d.doc!.rev} text={parts.body} name={name} pull={d.pull} focus={!parts.body.trim() && !busy && !entry} onText={(md) => d.session.current?.set(head.current + md)} />
              <LinkChips path={path} />
            </>
          ) : <Other d={d} back={<Link className="btn" href="/notite">{t('Vezi toate notițele', 'See all notes')}</Link>} />}
        </article>
        <LinksPanel path={path} name={label({ path, name })} />
      </div>
    </>
  )
}

export function BoardPage({ path }: { path: string }) {
  const d = useDocument(path)
  const name = nameOf(path)
  useTitle(name)
  const { items } = useVault()
  const linked = items.find((i) => i.path === path)
  return (
    <>
      <Bar actions={<Menu path={path} d={d} />}>
        {dirOf(path) ? <><DirLink dir="">{t('Notițe', 'Notes')}</DirLink><Crumbs dir={dirOf(path)} /></> : <Link href="/planse">{t('Planșe', 'Boards')}</Link>}<i>/</i>{d.doc ? <Title path={path} d={d} /> : <b>{name}</b>}
        {d.status === 'ready' && <span className={'saved ' + d.state} role="status">{saved(d.state)}</span>}
      </Bar>
      <div className="board-page">
        <Conflict d={d} kind="board" name={name} />
        {d.doc ? <Board key={d.doc.rev} name={name} text={d.doc.text} pull={d.pull} onText={(t) => d.session.current?.set(t)} /> : <Other d={d} back={<Link className="btn" href="/planse">{t('Vezi toate planșele', 'See all boards')}</Link>} />}
        {d.doc && linked && <details className="float"><summary>{t('Legături', 'Links')}</summary><NearMap path={path} name={name} /><p className="hint">{pick(lang())(<>Scrie <code>[[Nume]]</code> pe planșă ca să o legi.</>, <>Type <code>[[Name]]</code> on the board to link it.</>)}</p></details>}
      </div>
    </>
  )
}
