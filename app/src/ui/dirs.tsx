'use client'
import { ChevronRight, Download, FileText, Folder, FolderInput, FolderOpen, FolderPlus, PencilLine, Pin, Plus, Spline, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { type ComponentProps, type DragEvent, type KeyboardEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { type Item, kindOf, nameProblem, plain } from '../core/doc'
import { many, t } from '../core/lang'
import { type Dir, dirLabel, dirName, dirOf, flat, inDir, moved, trail } from '../core/tree'
import { api, enc, href } from './api'
import { ExportFolder } from './export'
import { Dialog } from './shell'
import { opened } from './use-document'
import { useVault } from './vault'

/** Dosarul stă după #, deci numele lui nu ajunge la server. */
const mark = (dir: string) => (dir ? '#/' + enc(dir) : '#')
export const dirHref = (dir: string) => '/notite' + (dir && mark(dir))
/** Pagina de notițe se schimbă singură după #, dar doar la o legătură obișnuită; Next nu anunță schimbarea. */
export function DirLink({ dir, ...rest }: { dir: string } & Omit<ComponentProps<'a'>, 'href'>) {
  return usePathname() === '/notite' ? <a href={mark(dir)} {...rest} /> : <Link href={dirHref(dir)} {...rest} />
}
export const holds = (d: Dir) => [d.notes && many(d.notes, 'o notiță', 'notițe', 'one note', 'notes'), d.boards && many(d.boards, 'o planșă', 'planșe', 'one board', 'boards')].filter(Boolean).join(', ') || t('gol', 'empty')

/** Locurile ținute minte în browser se mută odată cu fișierele. */
function remember(from: string, to: string) {
  for (const k of ['tf:recent', 'tf:tree']) {
    try { localStorage.setItem(k, JSON.stringify((JSON.parse(localStorage.getItem(k) ?? '[]') as string[]).map((p) => moved(p, from, to)))) } catch {}
  }
}

/** Deschide un dosar. */
export function useGo() {
  const router = useRouter()
  return useCallback((dir: string) => { if (location.pathname.endsWith('/notite')) location.hash = mark(dir); else router.push(dirHref(dir)) }, [router])
}

/** Ce se poate face cu dosarele. Un fișier deschis se salvează întâi, apoi pagina îl urmează la locul nou. */
export function useDirs() {
  const { dirs, refresh, say, fail } = useVault()
  const router = useRouter()
  const go = useGo()

  async function act<T>(path: string, job: () => Promise<T>, to: (out: T) => string | null) {
    const o = opened.now
    const mine = o && (o.path === path || inDir(o.path, path)) ? o : null
    const out = mine ? await mine.settle(job) : await job().catch((e) => { fail(e); return undefined })
    if (out === undefined) return
    const next = to(out)
    if (next) remember(path, next)
    await refresh()
    if (mine) router.replace(next ? href({ kind: kindOf(mine.path)!, path: moved(mine.path, path, next) }) : dirHref(dirOf(path)))
    else if (location.pathname.endsWith('/notite')) {
      const dir = decodeURIComponent(location.hash.slice(2))
      if (dir === path || (dir && inDir(dir, path))) go(next ? moved(dir, path, next) : dirOf(path))
    }
    return out
  }
  const shift = (path: string, folder: boolean, inside: string) => act(path, () => (folder ? api.placeDir : api.place)(path, inside), (o) => o.path)

  return {
    async add(name: string, inside: string) {
      try {
        const { path } = await api.addDir(name, inside)
        await refresh()
        return path
      } catch (e) { fail(e) }
    },
    rename: (dir: string, name: string) => act(dir, () => api.renameDir(dir, name), (o) => o.path),
    async place(path: string, inside: string) {
      const from = dirOf(path)
      const folder = dirs.includes(path)
      if (from === inside || path === inside) return
      const out = await shift(path, folder, inside)
      if (out) say(inside ? t('Mutat în {inside}.', 'Moved to {inside}.', { inside: dirLabel(inside) }) : t('Scos din dosar.', 'Taken out of the folder.'), false, { label: t('Anulează', 'Undo'), run: () => void shift(out.path, folder, from) })
    },
    async drop(dir: string) {
      const out = await act(dir, () => api.dropDir(dir), () => null)
      if (!out) return
      const back = async () => {
        try { for (const p of out.trashed) await api.restore(p) } catch (e) { fail(e) }
        await refresh()
      }
      say(!out.gone ? t('Am păstrat dosarul: are și fișiere pe care Thinkfold nu le poate deschide.', 'We kept the folder: it also has files Thinkfold can’t open.') : out.trashed.length ? t('Dosarul e la gunoi.', 'The folder is in the trash.') : t('Dosarul gol a fost șters.', 'The empty folder was deleted.'), false, out.trashed.length ? { label: t('Pune la loc', 'Restore'), run: () => void back() } : undefined)
    },
  }
}

const TYPE = 'application/x-thinkfold'
export const drag = (path: string) => ({ draggable: true, onDragStart: (e: DragEvent) => { e.stopPropagation(); e.dataTransfer.setData(TYPE, path) } })
/** Un loc în care poți trage o notiță, o planșă sau un dosar. */
export function useDrop(dir: string) {
  const { place } = useDirs()
  const [over, setOver] = useState(false)
  return {
    'data-over': over || undefined,
    onDragOver: (e: DragEvent) => { if (!e.dataTransfer.types.includes(TYPE)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOver(true) },
    onDragLeave: (e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false) },
    onDrop: (e: DragEvent) => { const path = e.dataTransfer.getData(TYPE); setOver(false); if (path) { e.preventDefault(); void place(path, dir) } },
  }
}

export const Mark = ({ it, size }: { it: Item; size: number }) => {
  const Icon = it.pinned ? Pin : it.kind === 'note' ? FileText : Spline
  return <Icon size={size} strokeWidth={1.7} role="img" aria-label={it.pinned ? t('Fixată', 'Pinned') : it.kind === 'note' ? t('Notiță', 'Note') : t('Planșă', 'Board')} />
}

/** Drumul până la un dosar, în bara de sus. */
export const Crumbs = ({ dir }: { dir: string }) => trail(dir).map((d) => <span key={d} className="step"><i>/</i><DirLink dir={d}>{dirName(d)}</DirLink></span>)

/** Dosarele din bara din stânga. */
export function Tree() {
  const { tree, here, dir } = useVault()
  const [open, setOpen] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  useEffect(() => { try { setOpen(JSON.parse(localStorage.getItem('tf:tree') ?? '[]')) } catch {} }, [])
  const keep = (next: (old: string[]) => string[]) => setOpen((old) => { const n = next(old); localStorage.setItem('tf:tree', JSON.stringify(n)); return n })
  // Unde ești se vede mereu în arbore.
  useEffect(() => { if (dir) keep(() => { const old: string[] = JSON.parse(localStorage.getItem('tf:tree') ?? '[]'); return [...new Set([...old, ...trail(dir)])] }) }, [dir])
  const toggle = (path: string) => keep((old) => (old.includes(path) ? old.filter((p) => p !== path) : [...old, path]))
  const box = useRef<HTMLElement>(null)
  useEffect(() => { box.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }) }, [here, dir, open])
  const all = { open, toggle, here, dir }
  return (
    <section ref={box} className="tree" aria-label={t('Dosare', 'Folders')}>
      <header><span className="hint">{t('Dosare', 'Folders')}</span><button className="icon" aria-label={t('Dosar nou', 'New folder')} title={t('Dosar nou', 'New folder')} onClick={() => setAdding(true)}><Plus size={18} /></button></header>
      <ul>
        {tree.dirs.map((d) => <Branch key={d.path} d={d} {...all} />)}
        {tree.dirs.length > 0 && tree.items.length > 0 && <Branch d={{ ...tree, name: t('Fără dosar', 'No folder'), dirs: [], notes: tree.items.length, boards: 0 }} {...all} />}
      </ul>
      {adding && <NewDir inside="" close={() => setAdding(false)} />}
    </section>
  )
}

function Branch({ d, open, toggle, here, dir }: { d: Dir; open: string[]; toggle(path: string): void; here?: string; dir: string }) {
  const on = open.includes(d.path)
  const drop = useDrop(d.path)
  const at = usePathname() === '/notite' && dir === d.path && !!d.path
  const some = d.dirs.length + d.items.length > 0
  const Icon = !d.path ? FileText : on && some ? FolderOpen : Folder
  return (
    <li {...drop}>
      <div className="twig">
        <button className="twist" hidden={!some} aria-expanded={on} aria-label={on ? t('Strânge {name}', 'Collapse {name}', { name: d.name }) : t('Desfă {name}', 'Expand {name}', { name: d.name })} onClick={() => toggle(d.path)}><ChevronRight size={15} /></button>
        <DirLink dir={d.path} className="item" aria-current={at ? 'page' : undefined} {...(d.path ? drag(d.path) : {})}><Icon size={17} strokeWidth={1.7} aria-hidden="true" /><span>{d.name}</span><small>{d.notes + d.boards || ''}</small></DirLink>
      </div>
      {on && some && (
        <ul>
          {d.dirs.map((c) => <Branch key={c.path} d={c} open={open} toggle={toggle} here={here} dir={dir} />)}
          {d.items.map((i) => <li key={i.path}><Link href={href(i)} className="item" aria-current={i.path === here ? 'page' : undefined} {...drag(i.path)}><Mark it={i} size={15} /><span>{i.name}</span></Link></li>)}
        </ul>
      )}
    </li>
  )
}

/** Un dosar ca o mapă, pe pagina de notițe. */
export function DirCard({ d }: { d: Dir }) {
  const drop = useDrop(d.path)
  const inside = [...d.dirs, ...d.items].slice(0, 6).map((x) => x.name)
  return <li {...drop}><DirLink dir={d.path} className="dir" {...drag(d.path)}><b>{d.name}</b><small>{holds(d)}</small>{inside.length > 0 && <p>{inside.join(', ')}</p>}</DirLink></li>
}

/** Meniul cu trei puncte. Se închide la orice alegere sau la un click în afară. */
export function More({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null)
  const shut = () => { if (box.current) box.current.open = false }
  useEffect(() => {
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) shut() }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [])
  return (
    <details className="menu" ref={box} onKeyDown={(e) => { if (e.key === 'Escape') { shut(); box.current!.querySelector('summary')!.focus() } }}>
      <summary className="icon" aria-label={label}>{icon}</summary>
      <div onClick={shut}>{children}</div>
    </details>
  )
}

export function DirMenu({ d, icon }: { d: Dir; icon: ReactNode }) {
  const { rename } = useDirs()
  const [ask, setAsk] = useState<'name' | 'move' | 'drop' | 'out' | null>(null)
  const close = () => setAsk(null)
  return (
    <>
      <More icon={icon} label={t('Mai multe despre dosar', 'More folder actions')}>
        <button onClick={() => setAsk('name')}><PencilLine size={17} aria-hidden="true" />{t('Redenumește', 'Rename')}</button>
        <button onClick={() => setAsk('move')}><FolderInput size={17} aria-hidden="true" />{t('Mută în alt dosar', 'Move to another folder')}</button>
        <button onClick={() => setAsk('out')}><Download size={17} aria-hidden="true" />{t('Descarcă dosarul', 'Download folder')}</button>
        <button className="danger" onClick={() => setAsk('drop')}><Trash2 size={17} aria-hidden="true" />{t('Șterge dosarul', 'Delete folder')}</button>
      </More>
      {ask === 'name' && <Naming label={t('Redenumește dosarul', 'Rename folder')} start={d.name} hint={t('Legăturile dintre notițe rămân bune', 'Links between notes keep working')} go={t('Redenumește', 'Rename')} close={close} save={(name) => void rename(d.path, name)} />}
      {ask === 'move' && <MoveTo path={d.path} close={close} />}
      {ask === 'drop' && <DropDir d={d} close={close} />}
      {ask === 'out' && <ExportFolder dir={d.path} close={close} />}
    </>
  )
}

function Naming({ label, start = '', hint, go, close, save }: { label: string; start?: string; hint: string; go: string; close(): void; save(name: string): void }) {
  const [name, setName] = useState(start)
  const bad = name.trim() ? nameProblem(name) : null
  const ok = !!name.trim() && !bad
  const done = () => { if (!ok) return; close(); if (name.trim() !== start) save(name.trim()) }
  return (
    <Dialog close={close} label={label}>
      <input autoFocus value={name} placeholder={t('Cum se numește dosarul?', 'What is the folder called?')} aria-label={t('Numele dosarului', 'Folder name')} aria-invalid={!!bad} onFocus={(e) => e.target.select()} onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); done() } }} />
      <footer><span className={bad ? 'hint bad' : 'hint'}>{bad ?? hint}</span><button className="btn" disabled={!ok} onClick={done}>{go}</button></footer>
    </Dialog>
  )
}

export function NewDir({ inside, close }: { inside: string; close(): void }) {
  const { add } = useDirs()
  const go = useGo()
  return <Naming label={t('Dosar nou', 'New folder')} hint={inside ? t('În {inside}', 'In {inside}', { inside: dirLabel(inside) }) : t('Poți pune un dosar în altul', 'Folders can go inside folders')} go={t('Creează dosarul', 'Create folder')} close={close} save={(name) => void add(name, inside).then((d) => { if (d) go(d) })} />
}

function DropDir({ d, close }: { d: Dir; close(): void }) {
  const { drop } = useDirs()
  return (
    <Dialog close={close} label={t('Șterge dosarul', 'Delete folder')}>
      <div className="leaving">
        <h2>{t('Ștergi dosarul „{name}”?', 'Delete the folder “{name}”?', { name: d.name })}</h2>
        <p>{d.notes + d.boards ? t('Ce e în el ({d}) merge la gunoi. De acolo se poate pune la loc.', 'What’s inside ({d}) goes to the trash. You can restore it from there.', { d: holds(d) }) : t('E gol, deci nu se pierde nimic.', 'It’s empty, so nothing is lost.')}</p>
        <div className="acts"><button className="btn red" onClick={() => { close(); void drop(d.path) }}>{t('Șterge dosarul', 'Delete folder')}</button><button className="btn soft" autoFocus onClick={close}>{t('Renunță', 'Cancel')}</button></div>
      </div>
    </Dialog>
  )
}

/** Alege un dosar pentru o notiță, o planșă sau alt dosar. Un nume nou face dosarul pe loc. */
export function MoveTo({ path, close }: { path: string; close(): void }) {
  const { tree, dirs } = useVault()
  const { add, place } = useDirs()
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const query = plain(q.trim())
  const now = dirOf(path)
  const rows: { id: string; title: string; deep: number; tag?: string; run(): void }[] = [
    { dir: '', title: t('Fără dosar', 'No folder'), deep: 0 },
    ...flat(tree).filter(({ dir }) => !dirs.includes(path) || (dir.path !== path && !inDir(dir.path, path))).map(({ dir, deep }) => ({ dir: dir.path, title: query ? dirLabel(dir.path) : dir.name, deep: query ? 0 : deep })),
  ].filter((r) => plain(r.title).includes(query)).map((r) => ({ id: r.dir, title: r.title, deep: r.deep, tag: r.dir === now ? t('locul de acum', 'current location') : undefined, run: () => { close(); void place(path, r.dir) } }))
  const name = q.trim()
  if (name && !nameProblem(name) && !dirs.some((d) => !dirOf(d) && plain(dirName(d)) === query)) rows.push({ id: '+', title: name, deep: 0, tag: t('dosar nou', 'new folder'), run: () => { close(); void add(name, '').then((d) => { if (d) void place(path, d) }) } })
  const on = Math.min(at, rows.length - 1)
  useEffect(() => { list.current?.children[on]?.scrollIntoView({ block: 'nearest' }) }, [on])
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((on + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % Math.max(1, rows.length)) }
    else if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); rows[on]?.run() }
  }
  return (
    <Dialog close={close} label={t('Mută în dosar', 'Move to folder')}>
      <input autoFocus value={q} placeholder={t('În ce dosar? Alege sau scrie un nume nou', 'Which folder? Pick one or type a new name')} aria-label={t('Dosarul', 'Folder')} role="combobox" aria-expanded="true" aria-controls="dosare" aria-activedescendant={rows[on] && 'd' + on}
        onChange={(e) => { setQ(e.target.value); setAt(0) }} onKeyDown={keys} />
      <ul id="dosare" role="listbox" ref={list}>
        {rows.map((r, i) => (
          <li key={r.id} id={'d' + i} role="option" aria-selected={i === on} style={{ paddingLeft: 18 + r.deep * 22 }} onMouseMove={() => i !== at && setAt(i)} onClick={r.run}>
            <span className="dir-row">{r.id === '+' ? <FolderPlus size={18} aria-hidden="true" /> : <Folder size={18} aria-hidden="true" />}<b>{r.title}</b></span>{r.tag && <em>{r.tag}</em>}
          </li>
        ))}
      </ul>
    </Dialog>
  )
}

/** Alegerea dosarului pentru o notiță nouă. */
export function DirField({ value, set }: { value: string; set(dir: string): void }) {
  const { tree } = useVault()
  if (!tree.dirs.length) return null
  return (
    <label className="in-dir"><Folder size={17} aria-hidden="true" /><span>{t('Dosar', 'Folder')}</span>
      <select className="field" value={value} onChange={(e) => set(e.target.value)}>
        <option value="">{t('Fără dosar', 'No folder')}</option>
        {flat(tree).map(({ dir, deep }) => <option key={dir.path} value={dir.path}>{'\u00a0'.repeat(deep * 4) + dir.name}</option>)}
      </select>
    </label>
  )
}
