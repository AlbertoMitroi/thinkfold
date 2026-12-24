'use client'
import { LANGS, type Lang, lang, locale, many, sentences, t } from '../core/lang'
import { READY } from '../limbi/ready'
import { Download, FileUp, FolderUp, MessagesSquare } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { examples } from '../core/examples'
import { SOURCES, type Source } from '../core/talks'
import type { Brought } from '../core/vault'
import { api, talks } from './api'
import { Assistants, Journal, Phone } from './computer'
import { saveAll } from './files'
import { Under } from './ink'
import { type Size, type Theme, setLook, useLook, useMod } from './look'
import { Bar } from './shell'
import { useVault } from './vault'
import { VersionPart } from './version'

const joined = (l: string[]) => new Intl.ListFormat(locale(), { type: 'conjunction' }).format(l)
const removed = (n: number) => many(n, 'O parolă sau cheie a fost scoasă din conversații.', 'parole și chei au fost scoase din conversații.', 'One password or key was removed from the chats.', 'passwords and keys were removed from the chats.')
/** Ce s-a adus, pe înțelesul omului. */
function report(b: Brought) {
  const got = [b.notes && many(b.notes, 'o notiță', 'notițe', 'one note', 'notes'), b.boards && many(b.boards, 'o planșă', 'planșe', 'one board', 'boards'), b.images && many(b.images, 'o imagine', 'imagini', 'one image', 'images'), b.talks && many(b.talks, 'o conversație', 'conversații', 'one chat', 'chats'), b.sources && many(b.sources, 'un document la Surse', 'documente la Surse', 'one document in Sources', 'documents in Sources')].filter(Boolean) as string[]
  const rest = [
    b.same && many(b.same, 'Un fișier era deja aici.', 'fișiere erau deja aici.', 'One file was already here.', 'files were already here.'),
    b.renamed.length && many(b.renamed.length, 'Un fișier avea un nume ocupat și a primit „(import)” la sfârșit.', 'fișiere aveau nume ocupate și au primit „(import)” la sfârșit.', 'One file had a name that was taken, so it got “(import)” at the end.', 'files had names that were taken, so they got “(import)” at the end.'),
    b.secrets && removed(b.secrets),
    b.skipped && many(b.skipped, 'Un fișier nu s-a potrivit, deci l-am sărit.', 'fișiere nu s-au potrivit, deci le-am sărit.', 'One file didn’t fit, so it was skipped.', 'files didn’t fit, so they were skipped.'),
  ].filter(Boolean)
  return sentences([got.length ? t('Am adus {got}.', 'Imported {got}.', { got: joined(got) }) : t('Nimic nou de adus.', 'Nothing new to import.'), ...rest])
}

/** Aduce fișiere sau arhive din alte aplicații. */
export function Bring({ folder }: { folder?: boolean }) {
  const { say, fail, refresh } = useVault()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (folder) input.current?.setAttribute('webkitdirectory', '') }, [folder])
  const go = async (files: File[]) => {
    if (!files.length || busy) return
    setBusy(true)
    try { say(report(await api.bring(files)), false, { label: t('Bine', 'OK'), run: () => {} }); await refresh() } catch (e) { fail(e) }
    setBusy(false)
  }
  const Icon = folder ? FolderUp : FileUp
  return (
    <>
      <button className="btn soft" disabled={busy} onClick={() => input.current!.click()}><Icon size={18} aria-hidden="true" />{busy ? t('Se aduce...', 'Importing...') : folder ? t('Alege un folder', 'Choose a folder') : t('Adu fișiere', 'Import files')}</button>
      <input ref={input} type="file" hidden multiple aria-label={folder ? t('Folder de adus', 'Folder to import') : t('Fișiere de adus', 'Files to import')} accept={folder ? undefined : '.zip,.pdf,.docx,.pptx,.html,.htm,.md,.markdown,.txt,.excalidraw,.json,.png,.jpg,.jpeg,.gif,.webp,.avif'} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; void go(f) }} />
    </>
  )
}

/** Prima dată în Thinkfold: exemple sau notițele de altundeva. */
export function Start() {
  const { refresh, fail, say } = useVault()
  const [busy, setBusy] = useState(false)
  const add = async () => {
    setBusy(true)
    try { await api.bring(examples().map((f) => new File([f.text], f.path))); await refresh(); say(t('Cinci exemple, legate între ele. Au eticheta #exemplu.', 'Five examples, linked to each other. They have the #example tag.')) } catch (e) { fail(e) }
    setBusy(false)
  }
  return (
    <section className="begin">
      <div><h2>{t('Primul gând e cel mai greu', 'The first thought is the hardest')}</h2><p>{t('Vezi cum arată notițele legate între ele, sau adu ce ai deja din Obsidian, Notion ori ChatGPT.', 'See what linked notes look like, or bring what you already have from Obsidian, Notion or ChatGPT.')}</p></div>
      <button className="btn" disabled={busy} onClick={() => void add()}>{busy ? t('O clipă...', 'One moment...') : t('Pune câteva exemple', 'Add some examples')}</button>
      <Bring />
    </section>
  )
}

function Choice<T extends string>({ name, value, all, set }: { name: string; value: T; all: [T, string][]; set(v: T): void }) {
  return <div className="options" role="radiogroup" aria-label={name}>{all.map(([id, text]) => <label key={id}><input type="radio" name={name} checked={value === id} onChange={() => set(id)} /><span>{text}</span></label>)}</div>
}

/** Cu două-trei limbi ajung butoanele. Cu mai multe, o listă: pe telefon se deschide cea a sistemului. */
function Tongue({ set }: { set(to: Lang): void }) {
  if (READY.length <= 3) return <Choice<Lang> name={t('Limba', 'Language')} value={lang()} all={READY.map((l) => [l, LANGS[l].name])} set={set} />
  return <select className="pick" aria-label={t('Limba', 'Language')} value={lang()} onChange={(e) => set(e.target.value as Lang)}>{READY.map((l) => <option key={l} value={l} lang={LANGS[l].tag}>{LANGS[l].name}</option>)}</select>
}

/** Conversațiile pe care Claude Code și Codex le țin deja pe calculator. Vin numai după ce omul apasă. */
export function Local() {
  const { say, fail, refresh } = useVault()
  const [at, setAt] = useState<{ here: string[]; always: string[] } | null>(null)
  const [busy, setBusy] = useState('')
  useEffect(() => { talks.look().then(setAt, () => {}) }, [])
  if (!at?.here.length) return null
  const go = async (from: string[], keep: boolean | undefined, id: string) => {
    setBusy(id)
    try {
      const r = await talks.bring(from, keep)
      if (keep !== undefined) setAt({ ...at, always: from })
      await refresh()
      const got = joined([r.new && many(r.new, 'o conversație nouă', 'conversații noi', 'one new chat', 'new chats'), r.updated && many(r.updated, 'o conversație schimbată', 'conversații schimbate', 'one updated chat', 'updated chats')].filter(Boolean) as string[])
      say(sentences([got ? t('Am adus {got}.', 'Imported {got}.', { got }) : t('Nimic nou de adus.', 'Nothing new to import.'), r.secrets > 0 && removed(r.secrets)]), false, { label: t('Bine', 'OK'), run: () => {} })
    } catch (e) { fail(e) }
    setBusy('')
  }
  const toggle = async (s: string) => {
    const next = at.always.includes(s) ? at.always.filter((x) => x !== s) : [...at.always, s]
    if (next.length > at.always.length) return go(next, true, s)
    setAt({ ...at, always: next })
    try { await talks.keep(next) } catch (e) { fail(e) }
  }
  return (
    <section>
      <div>
        <h2>{t('Conversații de pe calculator', 'Chats on this computer')}</h2>
        <p className="hint">{t('Mesajele tale și răspunsurile primite. Parolele și cheile recunoscute se scot. Totul rămâne pe calculatorul tău.', 'Your messages and the replies. Passwords and keys we recognize are removed. Everything stays on your computer.')}</p>
        {at.here.map((s) => <label key={s} className="tick"><input type="checkbox" checked={at.always.includes(s)} disabled={!!busy} onChange={() => void toggle(s)} />{busy === s ? t('Se aduce din {SOURCES}...', 'Importing from {SOURCES}...', { SOURCES: SOURCES[s as Source] }) : t('Adu mereu din {SOURCES}', 'Always import from {SOURCES}', { SOURCES: SOURCES[s as Source] })}</label>)}
      </div>
      <div className="acts"><button className="btn soft" disabled={!!busy} onClick={() => void go(at.here, undefined, 'tot')}><MessagesSquare size={18} aria-hidden="true" />{busy === 'tot' ? t('Se aduc...', 'Importing...') : t('Adu-le acum', 'Import now')}</button></div>
    </section>
  )
}

const keys = (): [string, string][] => [['K', t('Caută în tot sau creează', 'Search everything or create')], ['J', t('Notează repede în ziua de azi', 'Jot something down on today’s page')], ['\\', t('Arată sau ascunde bara laterală', 'Show or hide the sidebar')], ['B', t('Îngroșat', 'Bold')], ['I', t('Înclinat', 'Italic')], ['Z', t('Anulează ultima schimbare', 'Undo')]]

export function SettingsPage() {
  const look = useLook()
  const mod = useMod()
  const { root, fail } = useVault()
  const [busy, setBusy] = useState(false)
  const save = async () => { setBusy(true); try { await saveAll() } catch (e) { fail(e) } setBusy(false) }
  const part = (title: string, text: ReactNode, act: ReactNode) => <section><div><h2>{title}</h2><p className="hint">{text}</p></div><div className="acts">{act}</div></section>
  return (
    <>
      <Bar><b>{t('Setări', 'Settings')}</b></Bar>
      <div className="page">
        <h1 className="mark"><Under color="var(--leaf)">{t('Setări', 'Settings')}</Under></h1>
        <div className="account settings">
          {part(t('Limba', 'Language'), t('Meniurile, mesajele și datele. Notițele tale rămân cum le-ai scris.', 'Menus, messages and dates. Your notes stay as you wrote them.'), <Tongue set={(to) => void api.speak(to).then(() => location.reload(), fail)} />)}
          {part(t('Culori', 'Colors'), t('Automat urmează setarea dispozitivului.', 'Auto follows your device setting.'), <Choice<Theme> name={t('Culori', 'Colors')} value={look.theme} all={[['auto', t('Automat', 'Auto')], ['light', t('Deschis', 'Light')], ['dark', t('Întunecat', 'Dark')]]} set={(theme) => setLook({ theme })} />)}
          {part(t('Mărimea textului', 'Text size'), t('În notițe și în conversații.', 'In notes and chats.'), <Choice<Size> name={t('Mărimea textului', 'Text size')} value={look.size} all={[['mic', t('Mic', 'Small')], ['normal', t('Normal', 'Medium')], ['mare', t('Mare', 'Large')]]} set={(size) => setLook({ size })} />)}
          <VersionPart />
          {part(t('Adu notițe', 'Import notes'), t('Din Obsidian, Notion sau orice folder cu fișiere Markdown (.md), ca arhivă .zip sau direct. Tot de aici aduci conversațiile exportate din ChatGPT sau Claude. Ce ai deja nu se schimbă.', 'From Obsidian, Notion, or any folder of Markdown (.md) files, as a .zip or as is. You can also import your ChatGPT or Claude export here. Nothing you already have changes.'), <><Bring /><Bring folder /></>)}
          {part(t('Ia-ți notițele cu tine', 'Take your notes with you'), t('Un fișier .zip cu notițele, planșele, imaginile și ce e în Gunoi. Se deschide și fără Thinkfold.', 'A .zip file with your notes, boards, images, and trash. You can open it without Thinkfold.'), <button className="btn soft" disabled={busy} onClick={() => void save()}><Download size={18} aria-hidden="true" />{busy ? t('O clipă...', 'One moment...') : t('Descarcă tot', 'Download everything')}</button>)}
          <Assistants />
          <Journal />
          <Phone />
          <Local />
          <section>
            <div><h2>{t('Scurtături', 'Shortcuts')}</h2><dl className="keys">{keys().map(([k, what]) => <div key={k}><dt><kbd>{mod}{k}</kbd></dt><dd>{what}</dd></div>)}<div><dt><kbd>/</kbd></dt><dd>{t('Titluri, liste, tabele, planșe', 'Headings, lists, tables, boards')}</dd></div><div><dt><kbd>[[</kbd></dt><dd>{t('Leagă altă notiță', 'Link another note')}</dd></div><div><dt><kbd>[ ]</kbd></dt><dd>{t('Căsuță', 'A checkbox')}</dd></div><div><dt><kbd>#</kbd></dt><dd>{t('O etichetă, de exemplu #rețete', 'A tag, for example #recipes')}</dd></div></dl></div>
          </section>
          {part(t('Unde stau notițele', 'Where your notes are'), root, null)}
        </div>
      </div>
    </>
  )
}
