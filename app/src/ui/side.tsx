'use client'
import { PanelLeft } from 'lucide-react'
import { type KeyboardEvent, type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { t } from '../core/lang'
import { NARROW, WIDE } from './boot'
import { getLook, setLook, useLook, useMod } from './look'

/**
 * Bara din stânga. Se ascunde de tot, se lățește, iar cât e ascunsă alunecă peste pagină când mouse-ul ajunge la margine și pleacă odată cu el.
 * Pagina se așază o singură dată la locul nou, apoi doar alunecă până acolo: și o planșă mare rămâne fluidă.
 */
const START = 250
/** Cât de lată e marginea care o cheamă, ca în globals.css. */
const EDGE = 9
const width = () => getLook().wide ?? START
const phone = () => matchMedia('(max-width: 760px)').matches

/** Mută pagina din locul în care era, lin. O apăsare venită în mijlocul mișcării continuă de unde a ajuns. */
function glide(by: number) {
  const main = document.querySelector<HTMLElement>('.main')
  // Planșa își ține minte locul pe ecran: află că s-a mutat abia când s-a oprit.
  const settled = () => window.dispatchEvent(new Event('resize'))
  if (!main || matchMedia('(prefers-reduced-motion: reduce)').matches) return settled()
  const from = by + new DOMMatrix(getComputedStyle(main).transform).m41
  for (const a of main.getAnimations()) if (a.id === 'side') a.cancel()
  main.animate([{ transform: `translateX(${from}px)` }, { transform: 'none' }], { id: 'side', duration: 240, easing: 'cubic-bezier(.2, .8, .2, 1)' }).finished.then(settled, () => {})
}
export function toggleSide() {
  if (phone()) return
  const off = getLook().side === 'off'
  setLook({ side: off ? undefined : 'off' })
  glide(off ? -width() : width())
}

/** Cât bara e ascunsă: când să apară peste pagină și când să plece. */
export function usePeek(side: RefObject<HTMLElement | null>) {
  const off = useLook().side === 'off'
  const [peek, setPeek] = useState(false)
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined)
  /** Ultimul loc al mouse-ului, și dacă bara a fost închisă anume cât el era chiar la margine: atunci nu o mai cheamă până nu pleacă de acolo. */
  const x = useRef(Infinity)
  const mute = useRef(false)
  const plan = useCallback((to: boolean, ms: number) => { clearTimeout(wait.current); wait.current = setTimeout(() => setPeek(to), ms) }, [])
  useEffect(() => { clearTimeout(wait.current); setPeek(false) }, [off])
  useEffect(() => {
    if (!peek) return
    // Cine e cu tastatura sau scrie în bară nu o pierde fiindcă a mișcat mouse-ul.
    const held = () => !!side.current?.contains(document.activeElement) && !!document.activeElement?.matches(':focus-visible')
    let leaving = false
    const shut = () => { mute.current = x.current <= EDGE; setPeek(false) }
    const at = (to: number) => {
      x.current = to
      const out = to > (side.current?.getBoundingClientRect().right ?? 0) + 20 && !held()
      if (out === leaving) return
      leaving = out
      if (out) plan(false, 260)
      else clearTimeout(wait.current)
    }
    const move = (e: globalThis.PointerEvent | DragEvent) => { if (!('pointerType' in e) || e.pointerType === 'mouse') at(e.clientX) }
    const press = (e: globalThis.PointerEvent) => { const el = e.target as Element; if (!side.current?.contains(el) && !el.closest('.slide, .grip, dialog, .toasts')) shut() }
    const gone = () => { if (!held()) { leaving = true; plan(false, 500) } }
    const key = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) shut() }
    window.addEventListener('pointermove', move)
    window.addEventListener('dragover', move)
    window.addEventListener('pointerdown', press)
    window.addEventListener('keydown', key)
    document.documentElement.addEventListener('mouseleave', gone)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('dragover', move)
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('keydown', key)
      document.documentElement.removeEventListener('mouseleave', gone)
    }
  }, [peek, plan, side])
  useEffect(() => () => clearTimeout(wait.current), [])
  /** Marginea cheamă bara. O trecere grăbită sau o selecție trasă până la margine nu o cheamă. */
  const call = {
    onPointerEnter: (e: PointerEvent) => { x.current = e.clientX; if (off && !e.buttons && !mute.current) plan(true, e.pointerType === 'mouse' ? 130 : 0) },
    onPointerLeave: () => { mute.current = false; if (!peek) clearTimeout(wait.current) },
    onDragEnter: () => { if (off) plan(true, 130) },
  }
  return { off, peek: off && peek, call }
}

export function SideButton({ off }: { off: boolean }) {
  const mod = useMod()
  const name = off ? t('Arată bara laterală ({mod}\\)', 'Show the sidebar ({mod}\\)', { mod }) : t('Ascunde bara laterală ({mod}\\)', 'Hide the sidebar ({mod}\\)', { mod })
  return <button className="icon slide" aria-label={name} title={name} aria-expanded={!off} aria-controls="bara" onClick={toggleSide}><PanelLeft size={19} aria-hidden="true" /></button>
}

/** Marginea de care se trage. Dublu clic: lățimea de la început. Trasă până aproape de tot, bara se ascunde. */
export function Grip() {
  const wide = useLook().wide ?? START
  const drag = useRef<{ left: number; to: number } | null>(null)
  const clamp = (n: number) => Math.round(Math.max(NARROW, Math.min(WIDE, n)))
  const show = (n: number) => document.documentElement.style.setProperty('--side-w', n + 'px')
  const start = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { left: e.currentTarget.parentElement!.getBoundingClientRect().left, to: wide }
    document.documentElement.dataset.grip = ''
  }
  const move = (e: PointerEvent) => {
    if (!drag.current) return
    drag.current.to = e.clientX - drag.current.left
    show(clamp(drag.current.to))
  }
  const end = () => {
    const d = drag.current
    if (!d) return
    drag.current = null
    delete document.documentElement.dataset.grip
    if (d.to < NARROW - 70) { show(wide); if (getLook().side !== 'off') toggleSide(); return }
    setLook({ wide: clamp(d.to) === START ? undefined : clamp(d.to) })
    window.dispatchEvent(new Event('resize'))
  }
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowLeft: wide - 16, ArrowRight: wide + 16, Home: NARROW, End: WIDE }[e.key]
    if (to === undefined) return
    e.preventDefault()
    setLook({ wide: clamp(to) })
  }
  return (
    <div className="grip" role="separator" tabIndex={0} aria-orientation="vertical" aria-controls="bara" aria-label={t('Lățimea barei laterale', 'Sidebar width')} aria-valuemin={NARROW} aria-valuemax={WIDE} aria-valuenow={wide}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={keys} onDoubleClick={() => setLook({ wide: undefined })} />
  )
}
