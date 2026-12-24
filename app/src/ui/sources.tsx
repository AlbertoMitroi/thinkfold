'use client'
import './sources.css'
import { Download, FileText, FileUp, FolderUp, Library, Plus, Printer, Square, Trash2, Undo2, WandSparkles, Waypoints } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type Item, nameOf, splitDoc } from '../core/doc'
import { gap, lang, locale, many, pick, sentences, t } from '../core/lang'
import { ACCEPT, callsFor, isPaper, pagesFrom, split, wikiDir } from '../core/sources'
import type { Brief } from '../server/wiki'
import { type WikiState, api, href, wiki } from './api'
import { useTitle } from './doc-page'
import { Export, usePrintKey } from './export'
import { Rays, Under } from './ink'
import { tint } from './links'
import { Markdown } from './markdown'
import { Bar, Finder } from './shell'
import { ago, label, useVault } from './vault'
import { rich } from './marks'

const num = (n: number) => n.toLocaleString(locale())
const about = (s: NonNullable<Item['source']>) => [s.pages > 0 && many(s.pages, 'o pagină', 'pagini', 'one page', 'pages'), many(s.words, 'un cuvânt', 'cuvinte', 'one word', 'words')].filter(Boolean).join(', ')
const readable = (f: File) => ACCEPT.some((e) => f.name.toLowerCase().endsWith(e)) && !f.name.startsWith('.')

/** Alege documentele sau trage-le aici. Textul lor se citește pe calculatorul ăsta. */
function Take({ big, done }: { big: boolean; done(paths: string[]): void }) {
  const { say, fail, refresh } = useVault()
  const files = useRef<HTMLInputElement>(null)
  const folder = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(0)
  const [over, setOver] = useState(false)
  useEffect(() => folder.current?.setAttribute('webkitdirectory', ''), [])
  const go = async (all: File[]) => {
    const good = all.filter(readable)
    if (!all.length || busy) return
    if (!good.length) return say(t('Citesc doar PDF, Word, PowerPoint, HTML, Markdown, text și CSV.', 'I can only read PDF, Word, PowerPoint, HTML, Markdown, text and CSV.'), true)
    setBusy(good.length)
    const got = { added: [] as string[], same: 0, bad: [] as { name: string; why: string }[] }
    try {
      // Pe rând, ca un folder mare să nu stea tot în memorie.
      for (const f of good) { const r = await wiki.add([f]); got.added.push(...r.added); got.same += r.same; got.bad.push(...r.bad); setBusy((n) => Math.max(1, n - 1)) }
    } catch (e) { fail(e) }
    await refresh()
    done(got.added)
    setBusy(0)
    const read = many(got.added.length, 'un document', 'documente', 'one document', 'documents')
    const said = sentences([got.added.length ? t('Am citit {read}.', 'Read {read}.', { read }) : !got.bad.length && t('Nimic nou.', 'Nothing new.'), got.same > 0 && many(got.same, 'Un document era deja aici.', 'documente erau deja aici.', 'One document was already here.', 'documents were already here.')])
    if (said) say(said)
    for (const b of got.bad.slice(0, 3)) say(`${b.name}: ${b.why}`, true)
  }
  const pick = (e: { target: HTMLInputElement }) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; void go(f) }
  return (
    <section className={over ? 'drop over' : 'drop'} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void go([...e.dataTransfer.files]) }}>
      <div>
        <h2>{busy ? t('Se citesc documentele. Rămase: {busy}', 'Reading documents. {busy} left', { busy: num(busy) }) : big ? t('Din ce documente vrei un wiki?', 'Which documents do you want a wiki from?') : t('Mai adaugă documente', 'Add more documents')}</h2>
        <p>{big ? t('Contracte, manuale, cursuri, rapoarte. Trage-le aici sau alege-le, iar un asistent AI le transformă în pagini scurte, legate între ele.', 'Contracts, manuals, courses, reports. Drag them here or choose them, and an AI assistant turns them into short, linked pages.') : t('PDF, Word, PowerPoint, HTML, Markdown, text sau CSV.', 'PDF, Word, PowerPoint, HTML, Markdown, text or CSV.')}</p>
      </div>
      <button className={big ? 'btn' : 'btn soft'} disabled={!!busy} onClick={() => files.current!.click()}><FileUp size={18} aria-hidden="true" />{t('Alege documente', 'Choose documents')}</button>
      <button className="btn soft" disabled={!!busy} onClick={() => folder.current!.click()}><FolderUp size={18} aria-hidden="true" />{t('Alege un folder', 'Choose a folder')}</button>
      <input ref={files} type="file" hidden multiple aria-label={t('Documente', 'Documents')} accept={ACCEPT.join(',')} onChange={pick} />
      <input ref={folder} type="file" hidden multiple aria-label={t('Folder cu documente', 'Folder of documents')} onChange={pick} />
    </section>
  )
}

const Pages = ({ paths, items }: { paths: string[]; items: Item[] }) => {
  const live = paths.flatMap((p) => items.find((i) => i.path === p) ?? [])
  return live.length ? <nav className="chips" aria-label={t('Pagini', 'Pages')}>{live.slice(0, 24).map((i) => <Link key={i.path} href={href(i)} style={{ background: tint(i) }}>{i.name}</Link>)}</nav> : null
}
const and = (names: string[], more: number) => t('{names} și încă {more}', '{names} and {more} more', { names: names.join(', '), more })
const undone = (r: { undone?: unknown }, what: string) => (r.undone ? t('Anulat: {what}', 'Undone: {what}', { what }) : what)
/** Ce a făcut o rulare, cu spus dacă a fost oprită. */
const done = (r: Brief, stopped: boolean) => (stopped ? t('{r}, oprit înainte de final', '{r}, stopped before the end', { r: did(r) }) : did(r))
const capital = (s: string) => s[0].toLocaleUpperCase(locale()) + s.slice(1)
const did = (r: Brief) => [r.made.length > 0 && many(r.made.length, 'o pagină nouă', 'pagini noi', 'one new page', 'new pages'), r.changed.length > 0 && many(r.changed.length, 'o pagină adusă la zi', 'pagini aduse la zi', 'one updated page', 'updated pages')].filter(Boolean).join(', ') || t('nicio pagină schimbată', 'no pages changed')

export function SourcesPage() {
  const { items, dirs, ready, tick, say, fail, refresh } = useVault()
  const [state, setState] = useState<WikiState | null>(null)
  const [engine, setEngine] = useState('')
  const [model, setModel] = useState('')
  const [notes, setNotes] = useState('')
  const [off, setOff] = useState<Set<string>>(new Set())
  const [extra, setExtra] = useState<string[]>([])
  const [finding, setFinding] = useState(false)
  const [busy, setBusy] = useState(false)
  /** Trecerea urmărită pe pagina asta: când se termină, rezultatul stă sus, nu la capătul listei. */
  const [watched, setWatched] = useState('')
  const home = wikiDir(dirs, items)
  const all = useMemo(() => items.filter((i) => i.source).map((i) => ({ i, pages: pagesFrom(items, home, i).length })).sort((a, b) => Number(a.pages > 0) - Number(b.pages > 0) || b.i.mtime - a.i.mtime), [items, home])
  const notesToo = extra.flatMap((p) => items.find((i) => i.path === p) ?? [])
  /** Documentele noi sunt alese de la început. Cele care au deja pagini, doar dacă omul le bifează. */
  const on = (path: string, pages: number) => (pages ? off.has('+' + path) : !off.has(path))
  const chosen = [...all.filter((s) => on(s.i.path, s.pages)).map((s) => s.i), ...notesToo]
  const flip = (path: string, pages: number) => setOff((s) => { const n = new Set(s); const k = pages ? '+' + path : path; if (!n.delete(k)) n.add(k); return n })

  const running = !!state?.now
  const nowId = state?.now?.id
  useEffect(() => { if (nowId) setWatched(nowId) }, [nowId])
  useEffect(() => { wiki.look(true).then((s) => { setState(s); setEngine((e) => e || localStorage.getItem('tf:motor') || s.engines?.[0]?.id || '') }, () => setState({ now: null, runs: [] })) }, [])
  // Ce se află o singură dată (asistenții, de unde e cererea) rămâne peste actualizări.
  const look = useCallback(() => wiki.look().then((s) => setState((old) => ({ ...old, ...s })), () => {}), [])
  useEffect(() => { if (!running) return; const t = setInterval(look, 1200); return () => clearInterval(t) }, [running, look])
  useEffect(() => { if (tick) void look() }, [tick, look])

  const who = state?.engines?.find((e) => e.id === engine) ?? state?.engines?.[0]
  const chars = chosen.map((i) => i.source?.chars ?? 6000)
  const words = chosen.reduce((n, i) => n + (i.source?.words ?? 0), 0)
  const calls = who ? chars.reduce((n, c) => n + callsFor(c, who.room), 0) : 0
  const start = async () => {
    if (!who) return
    setBusy(true)
    try {
      const { now } = await wiki.start({ sources: chosen.map((i) => i.path), engine: who.id, model: who.models ? model || who.models[0] : undefined, notes: notes.trim() || undefined })
      setState((s) => ({ ...s!, now }))
      setExtra([]); setOff(new Set())
    } catch (e) { fail(e) }
    setBusy(false)
  }
  const undo = async (id: string) => {
    try {
      const r = await wiki.undo(id)
      setState((s) => ({ ...s!, runs: r.runs }))
      await refresh()
      const kept = r.kept.length
      say(!kept ? t('Anulat. Totul e ca înainte.', 'Undone. Everything is as before.') : many(kept, 'Anulat. O pagină schimbată de tine între timp a rămas cum e.', 'pagini schimbate de tine între timp au rămas cum sunt, restul e anulat.', 'Undone. One page you changed in the meantime was left as it is.', 'pages you changed in the meantime were left as they are, the rest is undone.'))
    } catch (e) { fail(e) }
  }
  const now = state?.now
  const past = state?.runs.filter((r) => r.state !== 'merge') ?? []
  const last = now ? undefined : past.find((r) => r.id === watched)
  const pass = (r: Brief) => (
    <>
      <div>
        <b>{undone(r, r.sources.length > 3 ? and(r.sources.slice(0, 3), r.sources.length - 3) : r.sources.join(', '))}</b>
        <small>{r.name}, {ago(Date.parse(r.at))}: {r.state === 'greșeală' ? t('s-a oprit. {error}', 'it stopped. {error}', { error: r.error }) : done(r, r.state === 'oprit')}</small>
        {!r.undone && <Pages paths={[...r.made, ...r.changed]} items={items} />}
      </div>
      {!r.undone && r.made.length + r.changed.length > 0 && <button className="btn soft" onClick={() => void undo(r.id)}><Undo2 size={17} aria-hidden="true" />{t('Anulează', 'Undo')}</button>}
    </>
  )
  return (
    <>
      <Bar><b>{t('Surse', 'Sources')}</b></Bar>
      <div className="page wide">
        <header className="head"><h1 className="mark"><Under color="var(--sun)">{t('Surse', 'Sources')}</Under></h1></header>
        <Take big={ready && !all.length} done={(added) => setOff((s) => { const n = new Set(s); for (const p of added) n.delete(p); return n })} />

        {now && (
          <section className="going-on" aria-live="polite">
            <div><b>{t('{name} citește „{now}”', '{name} is reading “{now}”', { name: now.name, now: now.now })}</b><button className="btn soft" onClick={() => void wiki.stop().then((s) => setState((o) => ({ ...o, ...s })), fail)}><Square size={15} aria-hidden="true" />{t('Oprește', 'Stop')}</button></div>
            <progress max={now.of || 1} value={now.step} aria-label={t('Cât s-a făcut', 'Progress')} />
            <p className="hint">{now.of > 1 ? t('Pasul {step} din {of}. ', 'Step {step} of {of}. ', { step: Math.min(now.step + 1, now.of), of: now.of }) : ''}{rich(t('Poți pleca de pe pagină, lucrul continuă. {now} până acum.', 'You can leave this page, the work goes on. {now} so far.'), [], { now: capital(did(now)) })}</p>
            <Pages paths={[...now.made, ...now.changed]} items={items} />
          </section>
        )}

        {last && <section className="going-on result" aria-live="polite"><h2>{last.undone ? t('E ca înainte', 'Back to how it was') : last.state === 'gata' ? t('Gata', 'Done') : last.state === 'oprit' ? t('Oprit', 'Stopped') : t('Nu a mers până la capăt', 'It didn’t finish')}</h2><div className="pass">{pass(last)}</div></section>}

        {(all.length > 0 || notesToo.length > 0) && (
          <div className="srcs">
            <section>
              <div className="sum"><h2>{t('Documentele tale', 'Your documents')}</h2><span className="hint">{chosen.length ? many(chosen.length, 'unul ales', 'alese', 'one selected', 'selected') : t('niciunul ales', 'none selected')}</span></div>
              <ul>
                {notesToo.map((i) => <li key={i.path} className="src"><input type="checkbox" checked aria-label={t('Scoate {i}', 'Remove {i}', { i: label(i) })} onChange={() => setExtra((x) => x.filter((p) => p !== i.path))} /><Link href={href(i)}><b>{label(i)}</b><small>{t('notița ta', 'your note')}</small></Link><em className="fresh">{t('din notițe', 'from notes')}</em></li>)}
                {all.map(({ i, pages }) => (
                  <li key={i.path} className="src">
                    <input type="checkbox" checked={on(i.path, pages)} aria-label={t('Alege {name}', 'Select {name}', { name: i.name })} onChange={() => flip(i.path, pages)} />
                    <Link href={href(i)}><b>{i.name}</b><small>{about(i.source!)}</small></Link>
                    <em className={pages ? undefined : 'fresh'}>{pages ? many(pages, 'o pagină în wiki', 'pagini în wiki', 'one wiki page', 'wiki pages') : t('nou', 'new')}</em>
                  </li>
                ))}
              </ul>
              <button className="btn soft all" onClick={() => setFinding(true)}><Plus size={17} aria-hidden="true" />{t('Folosește și o notiță de-a ta', 'Add one of your notes')}</button>
            </section>

            <form className="ask" onSubmit={(e) => { e.preventDefault(); void start() }}>
              <h2>{t('Fă un wiki din ele', 'Turn them into a wiki')}</h2>
              {!state?.engines ? <p className="hint">{t('Caut asistenții de pe calculator...', 'Looking for assistants on this computer...')}</p> : state.here === false ? (
                <p className="hint">{t('De pe telefon poți adăuga documente, opri o rulare sau anula ce a făcut. Wiki-ul îl pornești de pe calculator, din Surse.', 'From your phone you can add documents, stop a run, or undo it. You start the wiki on your computer, in Sources.')}</p>
              ) : !who ? (
                // Când firma hotărăște cine citește documentele, nu arătăm o cale ocolitoare.
                state.byRule ? <p className="hint">{t('Firma ta hotărăște cine poate citi documentele, iar niciunul dintre asistenții permiși nu e pe calculatorul ăsta.', 'Your company decides who may read the documents, and none of the allowed assistants is on this computer.')}</p> : (
                <>
                  <p className="hint">{t('Nu am găsit niciun asistent care poate face asta de aici: Claude Code, Codex sau Ollama. Instalează unul și revino.', 'No assistant that can do this from here was found: Claude Code, Codex or Ollama. Install one and come back.')}</p>
                  <p className="hint">{rich(pick(lang())('Dacă folosești alt asistent, conectează-l din <1>Setări</1> și spune-i: „Fă pagini de wiki din sursele noi din Thinkfold”.', 'If you use another assistant, connect it in <1>Settings</1> and tell it: “Make wiki pages from the new sources in Thinkfold”.'), [(c) => <Link className="link" href="/setari">{c}</Link>])}</p>
                </>
                )
              ) : (
                <>
                  <fieldset>
                    <legend>{t('Cine le citește', 'Who reads them')}</legend>
                    <div className="options">{state.engines.map((e) => <label key={e.id}><input type="radio" name="motor" checked={who.id === e.id} onChange={() => { setEngine(e.id); localStorage.setItem('tf:motor', e.id) }} /><span>{e.name}</span></label>)}</div>
                  </fieldset>
                  {who.models && who.models.length > 1 && <label><b>{t('Modelul', 'Model')}</b><select className="field" value={model || who.models[0]} onChange={(e) => setModel(e.target.value)}>{who.models.map((m) => <option key={m}>{m}</option>)}</select></label>}
                  <label><b>{t('Ce te interesează', 'What you care about')}</b><textarea value={notes} maxLength={2000} placeholder={t('Opțional: termenele, sumele, cine răspunde de ce', 'Optional: deadlines, amounts, who is responsible for what')} onChange={(e) => setNotes(e.target.value)} /></label>
                  {who.note && <p className="where-to"><b>{who.note}</b></p>}
                  <p className="where-to" hidden={!!who.note}>{who.to ? <>{rich(pick(lang())('<1>Textul ajunge la {to}</1>, prin contul tău de {name}, și consumă din abonamentul tău.', '<1>The text goes to {to}</1>, through your {name} account, and uses your subscription.'), [(c) => <b>{c}</b>], { to: who.to, name: who.name })}</> : <>{rich(pick(lang())('<1>Textul rămâne pe calculator.</1> Un model de pe calculator e mai lent și greșește mai des decât unul mare.', '<1>The text stays on your computer.</1> A model on your computer is slower and makes more mistakes than a big one.'), [(c) => <b>{c}</b>])}</>}{gap()}{chosen.length > 0 && sentences([many(words, 'Cam un cuvânt de citit.', 'cuvinte de citit, aproximativ.', 'About one word to read.', 'words to read, roughly.'), many(calls, 'O cerere către asistent.', 'cereri către asistent.', 'One request to the assistant.', 'requests to the assistant.')])}</p>
                  <button className="btn" disabled={!chosen.length || busy || running}><WandSparkles size={18} aria-hidden="true" />{running ? t('Se lucrează...', 'Working...') : chosen.length ? t('Fă wiki-ul', 'Make the wiki') : t('Alege un document', 'Choose a document')}</button>
                  <p className="hint">{t('Paginile apar în dosarul Wiki, fiecare cu sursa ei. Notițele tale rămân neschimbate și poți anula tot ce a făcut atunci.', 'Pages appear in the Wiki folder, each with its source. Your notes stay as they are, and you can undo everything it did in that run.')}</p>
                </>
              )}
            </form>
          </div>
        )}

        {past.some((r) => r !== last) && (
          <section className="passes">
            <h2>{t('Ce s-a făcut', 'What was done')}</h2>
            <ul>{past.filter((r) => r !== last).map((r) => <li key={r.id} className={r.undone ? 'undone' : undefined}>{pass(r)}</li>)}</ul>
          </section>
        )}
        {ready && !all.length && !notesToo.length && (
          <>
            <ol className="how">
              <li><FileText size={26} strokeWidth={1.6} aria-hidden="true" /><b>{t('Alegi documentele', 'Pick the documents')}</b><p>{t('Thinkfold scoate textul pe calculatorul tău și păstrează originalul.', 'Thinkfold pulls out the text on your computer and keeps the original.')}</p></li>
              <li><WandSparkles size={26} strokeWidth={1.6} aria-hidden="true" /><b>{t('Un asistent le citește', 'An assistant reads them')}</b><p>{t('Claude, Codex sau un model local, cel pe care îl ai deja. Vezi înainte unde ajunge textul.', 'Claude, Codex or a local model, whichever you already have. You see where the text goes first.')}</p></li>
              <li><Waypoints size={26} strokeWidth={1.6} aria-hidden="true" /><b>{t('Primești un wiki', 'You get a wiki')}</b><p>{t('Pagini scurte, câte una pe subiect, legate între ele, fiecare cu sursa ei.', 'Short pages, one per subject, linked together, each with its source.')}</p></li>
            </ol>
            <p className="hint center">{rich(t('Ai deja notițe din care vrei un wiki? <1>Alege una</1>.', 'Already have notes you want a wiki from? <1>Pick one</1>.'), [(text) => <button className="link" onClick={() => setFinding(true)}>{text}</button>])}</p>
          </>
        )}
      </div>
      {finding && <Finder close={() => setFinding(false)} pick={(i) => { if (i.kind === 'note' && !i.source) setExtra((x) => [...new Set([...x, i.path])]) }} />}
    </>
  )
}

/** Un document adus: se citește, nu se scrie. */
export function SourcePage({ path }: { path: string }) {
  const { items, dirs, tick, say, fail, refresh } = useVault()
  const router = useRouter()
  const name = nameOf(path)
  const it = items.find((i) => i.path === path)
  const [text, setText] = useState<string | null | undefined>(undefined)
  const [max, setMax] = useState(2)
  useTitle(name)
  const [out, setOut] = useState(false)
  usePrintKey({ path })
  useEffect(() => { let live = true; api.read(path).then((d) => live && setText(d.text), () => live && setText(null)); return () => { live = false } }, [path, tick])
  const parts = useMemo(() => (text ? split(splitDoc(text, name).body, 12_000) : []), [text, name])
  const pages = useMemo(() => pagesFrom(items, wikiDir(dirs, items), { name }), [items, dirs, name])
  const trash = async () => {
    try {
      const { trashed } = await api.trash(path)
      router.push('/surse')
      await refresh()
      say(t('E la gunoi, cu tot cu original.', 'Moved to the trash, original included.'), false, { label: t('Pune la loc', 'Restore'), run: () => void api.restore(trashed).then(refresh, fail) })
    } catch (e) { fail(e) }
  }
  return (
    <>
      <Bar actions={it && <button className="icon" aria-label={t('Mută la gunoi', 'Move to trash')} title={t('Mută la gunoi', 'Move to trash')} onClick={() => void trash()}><Trash2 size={19} /></button>}><Link href="/surse">{t('Surse', 'Sources')}</Link><i>/</i><b>{name}</b></Bar>
      <div className="page talk">
        {text === undefined ? <p className="hint wait">{t('Se deschide...', 'Opening...')}</p> : text === null ? <div className="empty"><Rays size={40} /><h1 className="mark">{t('Nu e nimic aici', 'Nothing here')}</h1><p>{t('Documentul a fost mutat sau șters.', 'The document was moved or deleted.')}</p><Link className="btn" href="/surse">{t('Vezi sursele', 'See sources')}</Link></div> : (
          <>
            <h1 className="mark"><Under color="var(--sun)">{name}</Under></h1>
            <p className="hint">{it?.source && about(it.source)}{it?.source && isPaper(it.source.file) && <> · <a className="link" href={wiki.original(path)}><Download size={14} aria-hidden="true" /> {t('Descarcă originalul', 'Download the original')}</a></>} · <button className="link" onClick={() => setOut(true)}><Printer size={14} aria-hidden="true" /> {t('Tipărește și exportă', 'Print and export')}</button></p>
            {pages.length > 0 ? <nav className="chips pinned" aria-label={t('Pagini de wiki din documentul ăsta', 'Wiki pages made from this document')}>{pages.map((i) => <Link key={i.path} href={href(i)} style={{ background: tint(i) }}><Library size={15} aria-hidden="true" />{i.name}</Link>)}</nav> : <p className="hint">{rich(pick(lang())('Încă nu e în wiki. <1>Fă pagini din el</1>', 'Not in the wiki yet. <1>Make pages from it</1>'), [(c) => <Link className="link" href="/surse">{c}</Link>])}</p>}
            {parts.slice(0, max).map((part, i) => <article key={i} className="said"><Markdown text={part} /></article>)}
            {out && <Export path={path} close={() => setOut(false)} />}
            {parts.length > max && <button className="btn soft all" onClick={() => setMax(max + 4)}>{t('Arată mai departe', 'Show more')}</button>}
          </>
        )}
      </div>
    </>
  )
}
