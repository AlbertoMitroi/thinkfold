'use client'
import { lang, locale, t } from '../core/lang'
import { Excalidraw, FONT_FAMILY, MainMenu, convertToExcalidrawElements, getNonDeletedElements, getSceneVersion, restoreElements, serializeAsJSON } from './excalidraw'
import '@excalidraw/excalidraw/index.css'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import { FileText, StickyNote } from 'lucide-react'
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { extractLinks } from '../core/doc'
import { useDark } from './look'
import { Finder } from './shell'
import { useVault } from './vault'

type Added = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>

export default function Board({ name, text, onText, pull }: { name: string; text: string; onText(json: string): void; pull: RefObject<(() => void) | null> }) {
  const { open } = useVault()
  const dark = useDark()
  const api = useRef<ExcalidrawImperativeAPI | null>(null)
  const [pick, setPick] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mark = useRef<string | null>(null)
  const last = useRef(text)
  const told = useRef(onText)
  told.current = onText

  const initial = useMemo(() => {
    const d = text ? JSON.parse(text) : {}
    return {
      elements: restoreElements(d.elements ?? [], null, { refreshDimensions: true, repairBindings: true }),
      appState: { viewBackgroundColor: '#fffdf9', currentItemRoughness: 1, ...d.appState },
      files: d.files,
      scrollToContent: true,
    }
  }, [text])

  useEffect(() => {
    const save = () => {
      clearTimeout(timer.current)
      timer.current = undefined
      const a = api.current
      if (!a) return
      const json = serializeAsJSON(a.getSceneElements(), a.getAppState(), a.getFiles(), 'local')
      if (json !== last.current) { last.current = json; told.current(json) }
    }
    pull.current = () => { if (timer.current) save() }
    saver.current = save
    return () => { clearTimeout(timer.current); pull.current = null }
  }, [pull])
  const saver = useRef<() => void>(() => {})

  /** Lățimea textelor se știe abia după ce fontul lor e încărcat. O remăsurare nu e o editare, deci nu salvează. */
  const measure = async (a: ExcalidrawImperativeAPI) => {
    const want = new Map<number, string>()
    for (const e of a.getSceneElements()) if (e.type === 'text') want.set(e.fontFamily, (want.get(e.fontFamily) ?? '') + e.text)
    if (!want.size) return
    const name = (id: number) => Object.entries(FONT_FAMILY).find(([, v]) => v === id)?.[0] ?? 'Excalifont'
    await Promise.all([...want].map(([id, t]) => document.fonts.load(`20px "${name(id)}"`, [...new Set(t)].join('')))).catch(() => {})
    if (api.current !== a || timer.current) return
    mark.current = null
    a.updateScene({ elements: restoreElements(a.getSceneElementsIncludingDeleted(), null, { refreshDimensions: true, repairBindings: true }), captureUpdate: 'NEVER' })
  }

  const add = (els: Added, w: number, h: number) => {
    const a = api.current!
    const s = a.getAppState()
    const x = s.width / 2 / s.zoom.value - s.scrollX - w / 2 + (Math.random() - 0.5) * 60
    const y = s.height / 2 / s.zoom.value - s.scrollY - h / 2 + (Math.random() - 0.5) * 60
    const made = convertToExcalidrawElements(els!.map((e) => ({ ...e, x, y })) as Added)
    a.updateScene({ elements: [...a.getSceneElements(), ...made], appState: { selectedElementIds: { [made[0].id]: true } }, captureUpdate: 'IMMEDIATELY' })
  }

  return (
    <div className="board">
      <Excalidraw
        excalidrawAPI={(a) => {
          api.current = a
          // Pe un ecran mic, desenul se vede întreg de la început.
          setTimeout(() => void measure(a).then(() => { if (api.current === a && a.getAppState().width < 760) a.scrollToContent(undefined, { fitToContent: true }) }), 60)
        }}
        initialData={initial}
        name={name}
        langCode={lang() === 'en' || lang() === 'xx' ? 'en' : locale()}
        autoFocus
        theme={dark ? 'dark' : 'light'}
        aiEnabled={false}
        UIOptions={{ canvasActions: { loadScene: false, saveToActiveFile: false, toggleTheme: false } }}
        onChange={(els, state, files) => {
          const now = `${getSceneVersion(els)}|${els.length}|${state.viewBackgroundColor}|${Object.keys(files).length}`
          if (mark.current === null) { mark.current = now; return }
          if (mark.current === now) return
          mark.current = now
          clearTimeout(timer.current)
          timer.current = setTimeout(() => saver.current(), 350)
        }}
        onLinkOpen={(el, e) => {
          const all = getNonDeletedElements(api.current!.getSceneElements())
          const t = all.find((x) => x.type === 'text' && x.containerId === el.id) ?? (el.type === 'text' ? el : null)
          const to = t && 'originalText' in t ? extractLinks(t.originalText)[0] : undefined
          if (to) { e.preventDefault(); void open(to) }
        }}
        renderTopRightUI={() => (
          <div className="put">
            <button onClick={() => add([{ type: 'rectangle', x: 0, y: 0, width: 190, height: 130, backgroundColor: '#fff3bf', fillStyle: 'solid', strokeColor: '#e8c65a', roughness: 1, label: { text: t('Idee', 'Idea'), strokeColor: '#14243a', fontSize: 20 } }], 190, 130)}>
              <StickyNote size={17} aria-hidden="true" />{t('Bilețel', 'Sticky note')}
            </button>
            <button onClick={() => setPick(true)}><FileText size={17} aria-hidden="true" />{t('Pune o notiță', 'Add a note')}</button>
          </div>
        )}
      >
        <MainMenu>
          <MainMenu.DefaultItems.Export />
          <MainMenu.DefaultItems.SaveAsImage />
          <MainMenu.DefaultItems.SearchMenu />
          <MainMenu.DefaultItems.Help />
          <MainMenu.DefaultItems.ClearCanvas />
          <MainMenu.Separator />
          <MainMenu.DefaultItems.ChangeCanvasBackground />
        </MainMenu>
      </Excalidraw>
      {pick && (
        <Finder close={() => setPick(false)} pick={(it) => {
          const target = it.kind === 'board' ? it.name + '.excalidraw' : it.name
          const w = Math.min(340, Math.max(190, it.name.length * 12 + 60))
          // Linkul e doar butonul de deschidere; ținta reală e textul, care se repară la redenumire.
          add([{ type: 'rectangle', x: 0, y: 0, width: w, height: 80, backgroundColor: '#ffffff', fillStyle: 'solid', strokeColor: '#14243a', link: location.origin + '/notite', label: { text: `[[${target}]]`, strokeColor: '#1450b8', fontSize: 20 } }], w, 80)
        }} />
      )}
    </div>
  )
}
