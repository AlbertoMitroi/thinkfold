'use client'
// Tipărire și export: un singur dialog, pentru notițe, documente, planșe și dosare.
import './export.css'
import { Code, FileDown, FileText, Image, PenTool, Printer, Spline, TextAlignStart } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { type Kind, nameOf, today } from '../core/doc'
import { type Format, FORMATS, boardHtml, bundle, exportNote } from '../core/export'
import { lang, t } from '../core/lang'
import { dirName, inDir } from '../core/tree'
import { api } from './api'
import { boardPng, boardSvg, loader, printHtml } from './export-load'
import { download } from './files'
import { Dialog } from './shell'
import { useVault } from './vault'

type Way = 'print' | 'pdf' | 'png' | 'svg' | 'excalidraw' | Format
interface What { path: string; title?: string; flush?: () => Promise<unknown> }

const blob = (data: Uint8Array, type: string) => new Blob([data as BlobPart], { type })
const kindFor = (path: string): Kind => (path.endsWith('.md') ? 'note' : 'board')

function useExport() {
  const { resolve, say } = useVault()
  const warn = (missing: string[]) => { if (missing.length) say(t('Nu am găsit: {missing}', 'Couldn’t find: {missing}', { missing: missing.join(', ') }), true) }
  return async function run(way: Way, { path, title, flush }: What) {
    await flush?.()
    const name = nameOf(path)
    const { text } = await api.read(path)
    const print = way === 'print' || way === 'pdf'
    if (kindFor(path) === 'note') {
      const made = await exportNote(print ? 'html' : (way as Format), { name, text, title, lang: lang() }, loader(print ? 'html' : way, resolve))
      warn(made.missing)
      return print ? printHtml(new TextDecoder().decode(made.data), name) : download(blob(made.data, made.type), made.name)
    }
    if (way === 'excalidraw') return download(new Blob([text], { type: 'application/json' }), name + '.excalidraw')
    const pic = await (way === 'png' ? boardPng(text) : boardSvg(text))
    if (!pic) return say(t('Planșa e goală.', 'The board is empty.'), true)
    if (print) return printHtml(boardHtml(name, pic, lang()), name)
    download(blob(pic.data, pic.mime), `${name}.${way}`)
  }
}

function choices(kind: Kind) {
  const paper = [
    { way: 'print' as Way, Icon: Printer, label: t('Tipărește', 'Print') },
    { way: 'pdf' as Way, Icon: FileDown, label: kind === 'note' ? t('Salvează ca PDF', 'Save as PDF') : 'PDF', hint: t('În fereastra de tipărire alege „Salvează ca PDF”.', 'In the print window choose “Save as PDF”.') },
  ]
  return kind === 'note'
    ? [...paper,
        { way: 'docx' as Way, Icon: FileText, label: 'Word (.docx)' },
        { way: 'html' as Way, Icon: Code, label: 'HTML', hint: t('Un singur fișier, cu imaginile în el.', 'A single file, with its images inside.') },
        { way: 'md' as Way, Icon: PenTool, label: 'Markdown', hint: t('Fișierul notiței, așa cum e.', 'The note file, as it is.') },
        { way: 'txt' as Way, Icon: TextAlignStart, label: t('Text', 'Plain text') }]
    : [...paper,
        { way: 'png' as Way, Icon: Image, label: 'PNG' },
        { way: 'svg' as Way, Icon: Spline, label: 'SVG' },
        { way: 'excalidraw' as Way, Icon: PenTool, label: 'Excalidraw', hint: t('Fișierul planșei, pe care îl poți deschide și în alte programe.', 'The board file, to open in other apps.') }]
}

function Choices({ title, note, list, pick, close }: { title: string; note?: string; list: ReturnType<typeof choices>; pick(way: Way): Promise<unknown>; close(): void }) {
  const { fail } = useVault()
  const [busy, setBusy] = useState(false)
  const go = (way: Way) => {
    setBusy(true)
    void pick(way).then(close, (e) => { fail(e); setBusy(false) })
  }
  return (
    <Dialog close={close} label={title}>
      <div className="export">
        <h2>{title}</h2>
        {note && <p className="hint">{note}</p>}
        <div>
          {list.map(({ way, Icon, label, hint }) => (
            <button key={way} data-way={way} disabled={busy} onClick={() => go(way)}>
              <Icon size={19} strokeWidth={1.7} aria-hidden="true" /><span>{label}{hint && <small>{hint}</small>}</span>
            </button>
          ))}
        </div>
        <footer><span className="hint" role="status">{busy ? t('Se pregătește...', 'Preparing...') : ''}</span><button className="btn soft" onClick={close}>{t('Închide', 'Close')}</button></footer>
      </div>
    </Dialog>
  )
}

export function Export({ close, ...what }: What & { close(): void }) {
  const run = useExport()
  return <Choices title={t('Tipărește și exportă', 'Print and export')} list={choices(kindFor(what.path))} pick={(way) => run(way, what)} close={close} />
}

/** Ctrl sau Cmd + P tipărește documentul, nu pagina cu meniuri. */
export function usePrintKey(what: What) {
  const run = useExport()
  const { fail } = useVault()
  const now = useRef({ what, run })
  now.current = { what, run }
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'p') return
      e.preventDefault()
      void now.current.run('print', now.current.what).catch(fail)
    }
    // Înaintea planșei, care altfel ține tasta pentru ea.
    addEventListener('keydown', keys, true)
    return () => removeEventListener('keydown', keys, true)
  }, [fail])
}

/** Un dosar întreg, ca arhivă. */
export function ExportFolder({ dir, close }: { dir: string; close(): void }) {
  const { items, resolve, say } = useVault()
  const pick = async (way: Way) => {
    window.dispatchEvent(new Event('tf:flush'))
    const format = way as Format
    const files = await Promise.all(items.filter((i) => inDir(i.path, dir)).map(async (i) => ({ path: i.path, text: (await api.read(i.path)).text })))
    const out = await bundle({ format, dir, files, lang: lang(), load: loader(format, resolve), board: async (f) => { const p = await boardSvg(f.text); return p && { data: p.data, ext: 'svg' } } })
    download(blob(out.data, 'application/zip'), `${dirName(dir)} ${today()}.zip`)
    if (out.missing.length) say(t('Nu am găsit: {missing}', 'Couldn’t find: {missing}', { missing: out.missing.join(', ') }), true)
  }
  const list = choices('note').filter((c) => Object.hasOwn(FORMATS, c.way)).map((c) => ({ ...c, hint: c.way === 'md' ? t('Fișierele așa cum sunt, cu imaginile lor.', 'The files as they are, with their images.') : undefined }))
  return <Choices title={t('Descarcă dosarul', 'Download the folder')} note={t('O arhivă .zip, în formatul ales.', 'A .zip archive, in the format you choose.')} list={list} pick={pick} close={close} />
}
