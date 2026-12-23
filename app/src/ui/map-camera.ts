'use client'
// Mișcarea pe hartă, ca pe Google Maps: tras cu inerție, rotiță și pinch spre cursor, dublu click, taste.
import { type Cam, flight } from '../core/regions'

export interface Bounds { min: number; max: number; box: [number, number, number, number] }
export interface Gestures {
  /** O apăsare scurtă, în pixeli față de colțul hărții. */
  tap(x: number, y: number): void
  hover(x: number, y: number): void
  leave(): void
}

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export class Camera {
  cam: Cam = { x: 0, y: 0, k: 1 }
  bounds: Bounds = { min: 0.05, max: 3.2, box: [0, 0, 0, 0] }
  private moving = 0

  constructor(private el: HTMLElement, private changed: () => void) {}

  private size = () => [this.el.clientWidth, this.el.clientHeight]
  /** Punctul din lume de sub un punct de pe ecran. */
  world(x: number, y: number) {
    const [w, h] = this.size()
    return { x: (x - w / 2) / this.cam.k + this.cam.x, y: (y - h / 2) / this.cam.k + this.cam.y }
  }
  stop() { cancelAnimationFrame(this.moving); this.moving = 0; this.target = 0 }

  set(next: Cam) {
    const { min, max, box } = this.bounds
    this.cam = {
      k: Math.max(min, Math.min(max, next.k)),
      // Mijlocul ecranului rămâne deasupra hărții, ca să nu te rătăcești în gol.
      x: Math.max(box[0], Math.min(box[2], next.x)),
      y: Math.max(box[1], Math.min(box[3], next.y)),
    }
    this.changed()
  }
  pan(dx: number, dy: number) { this.set({ x: this.cam.x - dx / this.cam.k, y: this.cam.y - dy / this.cam.k, k: this.cam.k }) }
  /** Mărește ținând pe loc punctul (x, y) de pe ecran. */
  zoom(factor: number, x?: number, y?: number) {
    const [w, h] = this.size()
    const [px, py] = [x ?? w / 2, y ?? h / 2]
    const at = this.world(px, py)
    const k = Math.max(this.bounds.min, Math.min(this.bounds.max, this.cam.k * factor))
    this.set({ k, x: at.x - (px - w / 2) / k, y: at.y - (py - h / 2) / k })
  }

  private target = 0
  private anchor: [number?, number?] = []
  /** Mărire lină: rotița sare în trepte, harta nu. */
  ease(factor: number, x?: number, y?: number) {
    if (still()) return this.zoom(factor, x, y)
    const from = this.target || this.cam.k
    this.stop()
    this.target = Math.max(this.bounds.min, Math.min(this.bounds.max, from * factor))
    this.anchor = [x, y]
    const step = () => {
      const left = Math.log(this.target / this.cam.k)
      const done = Math.abs(left) < 0.01
      this.zoom(Math.exp(done ? left : left * 0.3), ...this.anchor)
      if (done) this.target = 0
      else this.moving = requestAnimationFrame(step)
    }
    this.moving = requestAnimationFrame(step)
  }

  fly(to: Cam) {
    this.stop()
    if (still()) return this.set(to)
    const way = flight(this.cam, to, this.el.clientWidth)
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / way.ms))
      this.set(way.at(t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2))
      if (t < 1) this.moving = requestAnimationFrame(step)
    }
    this.moving = requestAnimationFrame(step)
  }

  private glide(vx: number, vy: number) {
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(40, now - last)
      last = now
      this.pan(vx * dt, vy * dt)
      const fade = Math.exp(-dt / 300)
      vx *= fade
      vy *= fade
      if (Math.hypot(vx, vy) > 0.02) this.moving = requestAnimationFrame(step)
    }
    this.moving = requestAnimationFrame(step)
  }

  listen(on: Gestures) {
    const el = this.el
    const local = (e: { clientX: number; clientY: number }) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as [number, number] }
    const fingers = new Map<number, [number, number]>()
    let held: { x: number; y: number; moved: boolean; many: boolean } | null = null
    let trail: [number, number, number][] = []
    let lastTap = { t: 0, x: 0, y: 0 }

    const down = (e: PointerEvent) => {
      if (e.button) return
      const p = local(e)
      // O atingere în timpul zborului îl oprește, ca pe orice hartă.
      this.stop()
      el.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, p)
      if (fingers.size === 1) held = { x: p[0], y: p[1], moved: false, many: false }
      else if (held) held.many = held.moved = true
      trail = [[e.timeStamp, ...p]]
    }
    const move = (e: PointerEvent) => {
      const p = local(e)
      const was = fingers.get(e.pointerId)
      if (!was) { if (e.pointerType === 'mouse') on.hover(...p); return }
      if (fingers.size > 1) {
        const [a, b] = [...fingers.values()]
        fingers.set(e.pointerId, p)
        const [c, d] = [...fingers.values()]
        const before = Math.hypot(a[0] - b[0], a[1] - b[1]), after = Math.hypot(c[0] - d[0], c[1] - d[1])
        this.pan((c[0] + d[0] - a[0] - b[0]) / 2, (c[1] + d[1] - a[1] - b[1]) / 2)
        if (before > 8 && after > 8) this.zoom(after / before, (c[0] + d[0]) / 2, (c[1] + d[1]) / 2)
        return
      }
      if (held && !held.moved && Math.hypot(p[0] - held.x, p[1] - held.y) < (e.pointerType === 'touch' ? 9 : 4)) return
      fingers.set(e.pointerId, p)
      if (!held) return
      held.moved = true
      this.pan(p[0] - was[0], p[1] - was[1])
      trail = [...trail.filter((t) => e.timeStamp - t[0] < 90), [e.timeStamp, ...p]]
    }
    const up = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return
      // Degetul rămas continuă trasul, de unde e.
      if (fingers.size) { trail = []; return }
      const was = held
      held = null
      if (!was || e.type === 'pointercancel') return
      if (was.moved) {
        const first = trail[0], last = trail[trail.length - 1]
        if (!was.many && !still() && first && last && e.timeStamp - last[0] < 60 && last[0] - first[0] > 10) {
          const dt = last[0] - first[0]
          const vx = (last[1] - first[1]) / dt, vy = (last[2] - first[2]) / dt
          if (Math.hypot(vx, vy) > 0.25) this.glide(vx, vy)
        }
        return
      }
      const [x, y] = local(e)
      // Dublu click sau dublu tap: mai aproape, acolo.
      if (e.timeStamp - lastTap.t < 320 && Math.hypot(x - lastTap.x, y - lastTap.y) < 30) {
        lastTap.t = 0
        return this.ease(e.shiftKey ? 0.5 : 2, x, y)
      }
      lastTap = { t: e.timeStamp, x, y }
      on.tap(x, y)
    }

    let last = 0
    let aside = false
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const [x, y] = local(e)
      const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1
      const dx = e.deltaX * scale, dy = e.deltaY * scale
      // Pinch pe trackpad vine ca rotiță cu Ctrl.
      if (e.ctrlKey || e.metaKey) { this.stop(); return this.zoom(Math.exp(-Math.max(-60, Math.min(60, dy)) * 0.012), x, y) }
      // Ca pe Google Maps: derularea mărește, oriunde ai mâna. În lateral, plimbă. Hotărât o dată pe gest.
      const gap = e.timeStamp - last
      last = e.timeStamp
      if (gap > 220) aside = Math.abs(dx) > Math.abs(dy) * 1.5
      if (aside) { this.stop(); return this.pan(-dx, 0) }
      if (!dy) return
      const raw = Math.abs((e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0)
      const notch = e.deltaMode !== 0 || (raw >= 120 && raw % 120 === 0 && raw !== Math.abs(e.deltaY) * 3)
      if (notch || gap > 60) return this.ease(Math.exp(-Math.sign(dy) * Math.min(160, Math.max(notch ? 40 : 24, Math.abs(dy))) * 0.0028), x, y)
      // Pe trackpad, un gest scurt vine cu multă inerție: pasul are un plafon, ca harta să nu fugă.
      this.stop()
      this.zoom(Math.exp(-Math.max(-40, Math.min(40, dy)) * 0.0018), x, y)
    }
    // Safari pe Mac trimite pinch ca gest, nu ca rotiță.
    let pinched = 1
    const gesture = (e: Event) => {
      e.preventDefault()
      const g = e as Event & { scale: number; clientX: number; clientY: number }
      if (fingers.size) return
      if (e.type === 'gesturechange') { this.stop(); this.zoom(g.scale / pinched, ...local(g)) }
      pinched = e.type === 'gesturestart' ? 1 : g.scale
    }
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const step = 90
      const arrows: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }
      if (arrows[e.key]) { this.stop(); this.pan(...arrows[e.key]) }
      else if (e.key === '+' || e.key === '=') this.ease(1.5)
      else if (e.key === '-' || e.key === '_') this.ease(1 / 1.5)
      else if (e.key === 'Enter') on.tap(el.clientWidth / 2, el.clientHeight / 2)
      else return
      e.preventDefault()
    }
    const leave = () => on.leave()
    const events: [string, (e: never) => void][] = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', leave], ['wheel', wheel], ['keydown', key], ['gesturestart', gesture], ['gesturechange', gesture], ['gestureend', gesture]]
    for (const [name, run] of events) el.addEventListener(name, run as EventListener, { passive: false })
    return () => { this.stop(); for (const [name, run] of events) el.removeEventListener(name, run as EventListener) }
  }
}
