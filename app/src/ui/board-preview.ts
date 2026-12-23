import { exportToSvg, restoreElements } from './excalidraw'
import { t } from '../core/lang'
import type { Item } from '../core/doc'
import { api } from './api'

const done = new Map<string, Promise<SVGSVGElement | null>>()

/** Desenul unei planșe, ca SVG. Se recalculează doar când fișierul se schimbă. */
export async function preview(it: Pick<Item, 'path' | 'mtime'>): Promise<SVGSVGElement | null> {
  const key = it.path + '\n' + it.mtime
  if (!done.has(key)) {
    if (done.size > 60) done.delete(done.keys().next().value!)
    done.set(key, draw(it.path).catch(() => { done.delete(key); return null }))
  }
  return ((await done.get(key)!)?.cloneNode(true) as SVGSVGElement | undefined) ?? null
}

async function draw(path: string) {
  const data = JSON.parse((await api.read(path)).text)
  const elements = restoreElements(data.elements, null, { refreshDimensions: true, repairBindings: true }).filter((e) => !e.isDeleted)
  if (!elements.length) return null
  const svg = await exportToSvg({ elements, files: data.files ?? {}, appState: { exportBackground: false, exportWithDarkMode: false }, exportPadding: 12 })
  svg.removeAttribute('width')
  svg.removeAttribute('height')
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', t('Desenul planșei', 'Board drawing'))
  return svg
}
