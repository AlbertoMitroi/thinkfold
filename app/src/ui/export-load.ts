// Ce cere exportul de la browser: imaginile de pe serverul nostru și desenul planșelor.
import { type Load, type Pic, safeHref } from '../core/export'
import { FOLDERS } from '../core/names'
import { t } from '../core/lang'
import type { Resolve } from '../core/graph'
import { api } from './api'

/** `word`: Word nu arată sigur WebP și AVIF, deci le facem PNG. */
async function picture(path: string, word: boolean): Promise<Pic | null> {
  const res = await fetch(api.image(path))
  if (!res.ok) return null
  let blob = await res.blob()
  const bitmap = await createImageBitmap(blob)
  const { width, height } = bitmap
  if (word && !/^image\/(png|jpeg|gif)$/.test(blob.type)) {
    const canvas = new OffscreenCanvas(width, height)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0)
    blob = await canvas.convertToBlob({ type: 'image/png' })
  }
  return { data: new Uint8Array(await blob.arrayBuffer()), mime: blob.type, width, height }
}

/** Elementele unei planșe, din textul fișierului. `null`: planșa e goală. */
async function drawing(text: string) {
  const lib = await import('./excalidraw')
  const data = JSON.parse(text)
  const elements = lib.restoreElements(data.elements, null, { refreshDimensions: true, repairBindings: true }).filter((e) => !e.isDeleted)
  return elements.length ? { lib, elements, files: data.files ?? {}, appState: { exportBackground: true, exportWithDarkMode: false, viewBackgroundColor: data.appState?.viewBackgroundColor ?? '#ffffff' } } : null
}

export async function boardSvg(text: string): Promise<Pic | null> {
  const d = await drawing(text)
  if (!d) return null
  const svg = await d.lib.exportToSvg({ elements: d.elements, files: d.files, appState: d.appState, exportPadding: 12 })
  // O legătură pusă pe un element rămâne doar dacă e sigură de apăsat.
  for (const a of svg.querySelectorAll('a')) for (const name of ['href', 'xlink:href']) if (a.hasAttribute(name) && !safeHref(a.getAttribute(name)!)) a.removeAttribute(name)
  return { data: new TextEncoder().encode(svg.outerHTML), mime: 'image/svg+xml', width: Number(svg.getAttribute('width')), height: Number(svg.getAttribute('height')) }
}

export async function boardPng(text: string): Promise<Pic | null> {
  const d = await drawing(text)
  if (!d) return null
  let size = { width: 0, height: 0 }
  // De două ori mai mare decât se arată, ca să iasă clar la tipar. Planșele uriașe se opresc la 4000 de pixeli.
  const blob = await d.lib.exportToBlob({ elements: d.elements, files: d.files, appState: d.appState, exportPadding: 12, mimeType: 'image/png', getDimensions: (width: number, height: number) => {
    const scale = Math.min(2, 4000 / Math.max(width, height))
    size = { width, height }
    return { width: width * scale, height: height * scale, scale }
  } })
  return { data: new Uint8Array(await blob.arrayBuffer()), mime: 'image/png', ...size }
}

export function loader(format: string, resolve: Resolve): Load {
  return async (r) => {
    if (r.kind === 'image') return (await picture(r.target, format === 'docx')) ?? (r.target.includes('/') ? null : picture(`${FOLDERS.file}/${r.target}`, format === 'docx'))
    const it = resolve(r.target)
    if (it?.kind !== 'board') return null
    const { text } = await api.read(it.path)
    const pic = await (format === 'docx' ? boardPng(text) : boardSvg(text))
    if (!pic) throw new Error(t('Planșa e goală.', 'The board is empty.'))
    return pic
  }
}

/** Tipărește un document HTML fără să plece din pagină. Numele lui e cel propus la „Salvează ca PDF”. */
export function printHtml(html: string, name: string) {
  document.getElementById('tipar')?.remove()
  const frame = document.createElement('iframe')
  frame.id = 'tipar'
  // Fără scripturi: în cadru e doar ce a ieșit din notiță.
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals')
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0'
  const title = document.title
  const back = () => {
    if (document.documentElement.dataset.printing === undefined) return
    delete document.documentElement.dataset.printing
    document.title = title
  }
  // `load` vine după ce s-au încărcat imaginile. `decode()` nu se mai întoarce pentru un SVG dintr-un cadru ascuns.
  frame.onload = () => {
    const page = frame.contentWindow!
    // Chrome ia numele fișierului din titlul paginii, nu din al cadrului.
    document.documentElement.dataset.printing = name
    document.title = name
    page.addEventListener('afterprint', back)
    addEventListener('pointerdown', back, { once: true })
    const before = document.activeElement as HTMLElement | null
    page.focus()
    page.print()
    // Altfel tastele rămân în cadrul ascuns.
    window.focus()
    if (before && before !== document.body) before.focus()
    else frame.blur()
  }
  frame.srcdoc = html
  document.body.append(frame)
}
