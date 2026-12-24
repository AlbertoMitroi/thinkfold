'use client'
import { many, t } from '../core/lang'
import { ChevronDown, ChevronUp, Maximize2, Minus, Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type Item, plain } from '../core/doc'
import { edgesOf } from '../core/graph'
import { type Cam, type Level, type Region, type Spots, count, group, layout, level, where } from '../core/regions'
import { href } from './api'
import { Under } from './ink'
import { useDark } from './look'
import { Camera } from './map-camera'
import { type Hit, type Scene, forget, paint, scene } from './map-draw'
import './map.css'
import { Bar } from './shell'
import { isDay, isSource, isTalk, label, useVault } from './vault'

/** Camera și locurile rămân doar în browser; locurile sunt ținute după un număr, nu după nume. */
const CAM = 'tf:harta', SPOTS = 'tf:harta-loc'
const read = <T,>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T } catch { return null } }
const write = (key: string, value: unknown) => { try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key) } catch { /* fără loc: harta merge și așa */ } }

interface Found { name: string; path?: string; region?: Region }

export function MapPage() {
  const { items, ready, resolve } = useVault()
  const router = useRouter()
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const map = useRef<Scene | null>(null)
  const camera = useRef<Camera | null>(null)
  const hits = useRef<Hit[]>([])
  const hot = useRef('')
  const picked = useRef('')
  const find = useRef('')
  const frame = useRef(0)
  /** Cât nu ai mișcat harta, ea se cuprinde singură, și după o redimensionare. */
  const fitted = useRef(true)
  const save = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [q, setQ] = useState('')
  const [at, setAt] = useState(-1)
  const [days, setDays] = useState(true)
  const [talks, setTalks] = useState(false)
  const [sources, setSources] = useState(false)
  const [drawn, setDrawn] = useState(0)
  const [view, setView] = useState<{ level: Level; way: Region[] }>({ level: 'mijloc', way: [] })
  const dark = useDark()

  const shown = useMemo(() => items.filter((i) => (days || !isDay(i.path)) && (talks || !isTalk(i.path)) && (sources || !isSource(i.path))), [items, days, talks, sources])
  const byPath = useMemo(() => new Map<string, Item>(shown.map((i) => [i.path, i])), [shown])
  const live = useRef(byPath)
  live.current = byPath
  /** Harta se reașază doar când se schimbă punctele sau legăturile, nu la fiecare literă scrisă. */
  const shape = useMemo(() => {
    // O legătură poate duce spre ceva ascuns acum de pe hartă.
    const edges = edgesOf(shown, resolve).filter((e) => byPath.has(e.a) && byPath.has(e.b))
    return { edges, sig: shown.map((i) => i.path).sort().join('\n') + '\n\n' + edges.map((e) => e.a + '>' + e.b).sort().join('\n') }
  }, [shown, byPath, resolve])

  const draw = useCallback(() => {
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      const c = canvas.current, s = map.current, cam = camera.current
      const g = c?.getContext('2d')
      if (!c || !g || !s || !cam) return
      const dpr = Math.min(2, devicePixelRatio || 1)
      const [w, h] = [c.clientWidth, c.clientHeight]
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr) }
      const from = c.getBoundingClientRect()
      const taken = [...(box.current?.querySelectorAll('[data-over]') ?? [])].map((e) => {
        const r = e.getBoundingClientRect()
        return [r.left - from.left - 4, r.top - from.top - 4, r.width + 8, r.height + 8] as [number, number, number, number]
      })
      const css = getComputedStyle(c)
      const started = performance.now()
      hits.current = paint(g, s, { cam: cam.cam, w, h, dpr, items: live.current, hot: hot.current, picked: picked.current, find: find.current, taken }, (name) => css.getPropertyValue(name).trim())
      c.dataset.ms = (performance.now() - started).toFixed(1)
      const side = Math.min(w, h)
      const next = { level: level(s.root, cam.cam.k, side), way: where(s.root, cam.cam.x, cam.cam.y, cam.cam.k, side) }
      box.current!.dataset.k = cam.cam.k.toFixed(3)
      setView((v) => (v.level === next.level && v.way.length === next.way.length && v.way.every((r, i) => r === next.way[i]) ? v : next))
    })
  }, [])

  /** Vederea care cuprinde un dreptunghi din lume, lăsând loc butoanelor. */
  const around = useCallback((x0: number, y0: number, x1: number, y1: number, most: number): Cam => {
    const c = canvas.current!
    const [w, h] = [c.clientWidth, c.clientHeight]
    const top = Math.min(h * 0.3, (head.current?.offsetHeight ?? 60) + 30), bottom = w < 700 ? 110 : 56, side = w < 700 ? 8 : 40
    const k = Math.min(most, (w - side * 2) / Math.max(1, x1 - x0), (h - top - bottom) / Math.max(1, y1 - y0))
    return { k, x: (x0 + x1) / 2, y: (y0 + y1) / 2 - (top - bottom) / 2 / k }
  }, [])
  // Câteva notițe au loc să fie fișe din prima.
  const whole = useCallback(() => around(...map.current!.box, map.current!.dots.length <= 6 ? 2 : 1.2), [around])
  const region = useCallback((r: Region) => around(r.x - r.r, r.y - r.r * 0.94, r.x + r.r, r.y + r.r * 0.94, 1.6), [around])

  const fit = useCallback((smoothly = true) => {
    const cam = camera.current
    if (!cam || !map.current) return
    fitted.current = true
    picked.current = ''
    const to = whole()
    if (smoothly) cam.fly(to)
    else cam.set(to)
    write(CAM, null)
  }, [whole])

  const limits = useCallback(() => {
    const s = map.current!, to = whole()
    camera.current!.bounds = { min: Math.min(0.5, to.k * 0.6), max: 3.2, box: [s.box[0], s.box[1] - 200, s.box[2], s.box[3] + 200] }
  }, [whole])

  const go = useCallback((to: Cam) => {
    fitted.current = false
    camera.current!.fly(to)
  }, [])

  useEffect(() => {
    const c = canvas.current!
    const cam = new Camera(c, () => {
      draw()
      clearTimeout(save.current)
      if (!fitted.current) save.current = setTimeout(() => write(CAM, camera.current?.cam), 250)
    })
    camera.current = cam
    const hit = (x: number, y: number) => hits.current.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h)
    const land = (x: number, y: number) => {
      const p = cam.world(x, y)
      // Cel mai adânc ținut vizibil de sub deget.
      return map.current?.lands.findLast((l) => l.on && Math.hypot(l.region.x - p.x, l.region.y - p.y) < l.region.r * 0.95)
    }
    const small = (r: Region) => r.r * cam.cam.k < Math.min(c.clientWidth, c.clientHeight) * 0.36
    const off = cam.listen({
      tap(x, y) {
        const h = hit(x, y)
        const item = h && live.current.get(h.path)
        if (item) { write(CAM, cam.cam); return router.push(href(item)) }
        const l = land(x, y)
        if (l && small(l.region)) go(region(l.region))
      },
      hover(x, y) {
        const h = hit(x, y)
        const l = h ? undefined : land(x, y)
        c.style.cursor = h || (l && small(l.region)) ? 'pointer' : 'grab'
        const item = h && live.current.get(h.path)
        c.title = item && label(item).length > 30 ? label(item) : ''
        if ((h?.path ?? '') !== hot.current) { hot.current = h?.path ?? ''; draw() }
      },
      leave() { if (hot.current) { hot.current = ''; draw() } },
    })
    // Orice mișcare făcută de om oprește cuprinderea automată.
    const mine = (e: Event) => { if (!(e instanceof KeyboardEvent) || e.key.startsWith('Arrow') || '+-=_'.includes(e.key)) fitted.current = false }
    for (const n of ['wheel', 'keydown', 'gesturestart', 'dblclick']) c.addEventListener(n, mine)
    const dragged = (e: PointerEvent) => { if (e.buttons || e.pointerType === 'touch') fitted.current = false }
    c.addEventListener('pointermove', dragged)
    const size = new ResizeObserver(() => {
      if (!map.current || !canvas.current) return
      limits()
      if (fitted.current) cam.set(whole())
      else draw()
    })
    size.observe(c)
    // Pentru teste: unde e pe ecran un ținut sau o notiță, după nume.
    Object.assign(c, {
      spot(name: string) {
        const s = map.current
        const r = s?.lands.find((l) => l.region.name === name)?.region
        const d = r ?? s?.dots.find((d) => live.current.get(d.path)?.name === name)
        return d ? { x: (d.x - cam.cam.x) * cam.cam.k + c.clientWidth / 2, y: (d.y - cam.cam.y) * cam.cam.k + c.clientHeight / 2 } : null
      },
    })
    return () => {
      off()
      size.disconnect()
      c.removeEventListener('pointermove', dragged)
      for (const n of ['wheel', 'keydown', 'gesturestart', 'dblclick']) c.removeEventListener(n, mine)
      cancelAnimationFrame(frame.current)
      frame.current = 0
      clearTimeout(save.current)
    }
  }, [draw, go, limits, region, router, whole])

  // Așezarea se face în felii, ca pagina să rămână vie și cu mii de notițe.
  useEffect(() => {
    if (!ready) return
    let timer: ReturnType<typeof setTimeout>
    const started = performance.now()
    let longest = 0
    const root = group(shown, shape.edges)
    const old = read<Spots>(SPOTS) ?? {}
    const work = layout(root, shape.edges, old, canvas.current!.clientHeight > canvas.current!.clientWidth * 1.2)
    const slice = () => {
      // Când pleci de pe pagină, React golește întâi referința și abia apoi oprește cronometrul.
      if (!canvas.current) return
      const from = performance.now()
      for (;;) {
        const step = work.next()
        if (step.done) {
          const first = !map.current
          map.current = scene(root, shape.edges, step.value)
          write(SPOTS, { ...(Object.keys(old).length > 6000 ? {} : old), ...step.value.spots })
          limits()
          const was = first ? read<Cam>(CAM) : null
          const b = map.current.box
          if (was && was.k > 0 && was.x >= b[0] && was.x <= b[2] && was.y >= b[1] - 200 && was.y <= b[3] + 200) { fitted.current = false; camera.current!.set(was) }
          // O bifă schimbată mută vederea lin, nu dintr-odată.
          else if (fitted.current) camera.current![first ? 'set' : 'fly'](whole())
          Object.assign(canvas.current!.dataset, { layout: String(Math.round(performance.now() - started)), slice: String(Math.round(Math.max(longest, performance.now() - from))) })
          setDrawn((n) => n + 1)
          return draw()
        }
        if (performance.now() - from > 30) break
      }
      longest = Math.max(longest, performance.now() - from)
      timer = setTimeout(slice)
    }
    longest = performance.now() - started
    timer = setTimeout(slice)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape.sig, ready, draw, limits, whole])

  useEffect(draw, [byPath, draw, dark, view])
  useEffect(() => {
    const again = () => { forget(); draw() }
    void Promise.all(['600 14px "Shantell Sans Variable"', '400 20px "Caveat Brush"', '400 13px "Onest Variable"'].map((f) => document.fonts.load(f, 'aășț'))).then(again) // ro
  }, [draw])

  const results = useMemo<Found[]>(() => {
    const want = plain(q.trim())
    const s = map.current
    if (!want || !s) return []
    const rank = (name: string) => { const n = plain(name); return n === want ? 0 : n.startsWith(want) ? 1 : n.includes(' ' + want) ? 2 : n.includes(want) ? 3 : 9 }
    const lands = s.lands.map((l) => ({ name: l.region.name, region: l.region, rank: rank(l.region.name) + 0.5 }))
    const notes = s.dots.flatMap((d) => { const i = byPath.get(d.path); return i ? [{ name: label(i), path: d.path, rank: rank(label(i)) }] : [] })
    return [...notes, ...lands].filter((x) => x.rank < 9).sort((a, b) => a.rank - b.rank)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, byPath, drawn])

  const search = (text: string) => {
    setQ(text)
    setAt(-1)
    find.current = plain(text.trim())
    picked.current = ''
    draw()
  }
  const goto = (step: number) => {
    if (!results.length) return
    const i = at < 0 ? (step > 0 ? 0 : results.length - 1) : (at + step + results.length) % results.length
    setAt(i)
    const r = results[i]
    if (r.region) { picked.current = ''; return go(region(r.region)) }
    const d = map.current!.by.get(r.path!)!
    picked.current = d.path
    go({ x: d.x, y: d.y, k: 2.1 })
  }
  const zoom = (f: number) => { fitted.current = false; camera.current!.ease(f) }

  const root = map.current?.root
  const way = view.way
  const here = way.length ? way[way.length - 1] : root
  const areas = root?.regions.length ? many(root.regions.length, '1 zonă', 'zone', '1 area', 'areas') : ''
  const links = many(shape.edges.length, '1 legătură', 'legături', '1 link', 'links')
  const about = !root ? t('Harta legăturilor.', 'Link map.') : areas ? t('Harta legăturilor: {total} în {areas}, {links}.', 'Link map: {total} in {areas}, {links}.', { total: count(root.size), areas, links }) : t('Harta legăturilor: {total}, {links}.', 'Link map: {total}, {links}.', { total: count(root.size), links })

  return (
    <>
      <Bar><b>{t('Harta', 'Map')}</b></Bar>
      <div
        className="map tf-map" ref={box} data-level={view.level} data-where={way.map((r) => r.name).join(' / ')}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' && !(e.key === '0' && e.target === canvas.current)) return
          e.preventDefault()
          if (q) search('')
          fit()
        }}
      >
        <div className="map-head" ref={head}>
          <h1 className="mark" data-over><Under color="var(--leaf)">{t('Harta', 'Map')}</Under></h1>
          <div className="map-find" data-over>
            <input
              className="field" type="search" placeholder={t('Găsește pe hartă', 'Find on the map')} aria-label={t('Găsește pe hartă', 'Find on the map')} value={q}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                const step = e.key === 'Enter' ? (e.shiftKey ? -1 : 1) : e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
                if (!step) return
                e.preventDefault()
                goto(step)
              }}
            />
            {q.trim() && (
              <span className="map-hits">
                <span role="status">{!results.length ? t('Nimic', 'Nothing') : at < 0 ? t('{results} găsite', '{results} found', { results: results.length }) : t('{at} din {results}', '{at} of {results}', { at: at + 1, results: results.length })}<span className="unseen">{at >= 0 && results[at] ? `: ${results[at].name}` : ''}</span></span>
                <button aria-label={t('Rezultatul dinainte', 'Previous result')} disabled={!results.length} onClick={() => goto(-1)}><ChevronUp size={17} /></button>
                <button aria-label={t('Rezultatul următor', 'Next result')} disabled={!results.length} onClick={() => goto(1)}><ChevronDown size={17} /></button>
              </span>
            )}
          </div>
          <div className="map-shown" data-over>
            <label className="check"><input type="checkbox" checked={days} onChange={(e) => setDays(e.target.checked)} />{t('Zile', 'Days')}</label>
            {items.some((i) => i.talk) && <label className="check"><input type="checkbox" checked={talks} onChange={(e) => setTalks(e.target.checked)} />{t('Conversații', 'Chats')}</label>}
            {items.some((i) => isSource(i.path)) && <label className="check"><input type="checkbox" checked={sources} onChange={(e) => setSources(e.target.checked)} />{t('Surse', 'Sources')}</label>}
          </div>
          {!!root?.regions.length && (
            <nav className="map-way" aria-label={t('Unde ești pe hartă', 'Where you are on the map')} data-over>
              <button aria-current={way.length ? undefined : 'location'} onClick={() => fit()}>{t('Tot', 'Everything')}</button>
              {way.map((r, i) => <span key={r.id}><i aria-hidden="true">/</i><button aria-current={i === way.length - 1 ? 'location' : undefined} onClick={() => go(region(r))}>{r.name}</button></span>)}
            </nav>
          )}
        </div>
        <canvas ref={canvas} tabIndex={0} role="application" aria-roledescription={t('hartă', 'map')} aria-label={about} aria-describedby="map-keys" />
        <p id="map-keys" className="unseen">{t('Săgețile mută harta, plus și minus o apropie sau o depărtează, Enter deschide ce e în mijloc, iar 0 sau Escape arată tot. Orice notiță o găsești și din câmpul de căutare.', 'Arrow keys move the map, plus and minus zoom in and out, Enter opens what’s in the middle, and 0 or Escape shows everything. You can also find any note with the search box.')}</p>
        {!!here?.regions.length && (
          <ul className="map-lands" aria-label={t('Zonele din {name}', 'Areas in {name}', { name: here.name })}>
            {here.regions.map((r) => <li key={r.id}><button onClick={() => go(region(r))}>{r.name}, {count(r.size)}</button></li>)}
          </ul>
        )}
        {shown.length > 0 && <p className="legend" data-over><i style={{ background: 'var(--note)' }} />{t('notiță', 'note')}<i style={{ background: 'var(--board)' }} />{t('planșă', 'board')}<i style={{ background: 'var(--day)' }} />{t('zi', 'day')}{talks && <><i style={{ background: 'var(--talk)' }} />{t('conversație', 'chat')}</>}{sources && <><i style={{ background: 'var(--source)' }} />{t('sursă', 'source')}</>}</p>}
        <div className="zoom" data-over>
          <button aria-label={t('Micșorează', 'Zoom out')} onClick={() => zoom(1 / 1.6)}><Minus size={18} /></button>
          <button aria-label={t('Arată tot', 'Show everything')} onClick={() => fit()}><Maximize2 size={16} /></button>
          <button aria-label={t('Mărește', 'Zoom in')} onClick={() => zoom(1.6)}><Plus size={18} /></button>
        </div>
        {ready && !drawn && shown.length > 0 && <p className="map-wait" role="status">{t('Se desenează harta…', 'Drawing the map…')}</p>}
        {ready && !shown.length && <div className="empty"><p>{t('Harta se desenează singură pe măsură ce scrii.', 'The map draws itself as you write.')}</p></div>}
      </div>
    </>
  )
}
