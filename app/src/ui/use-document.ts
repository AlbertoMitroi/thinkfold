'use client'
import { t } from '../core/lang'
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { Doc } from '../core/doc'
import { dirOf } from '../core/tree'
import { ApiError, api } from './api'
import { DocSession, type SessionIO } from './session'
import { useVault } from './vault'

const box = (path: string) => 'tf:draft:' + path
const io: SessionIO = {
  write: (...a) => api.write(...a),
  draft: {
    get: (p) => localStorage.getItem(box(p)),
    // Spațiul plin nu are voie să oprească scrisul; fișierul se salvează oricum imediat.
    set: (p, v) => { try { localStorage.setItem(box(p), v) } catch {} },
    drop: (p) => localStorage.removeItem(box(p)),
  },
}
/** Fișierul deschis acum. Cine îl mută din altă parte a paginii îl salvează întâi prin `settle`. */
export const opened: { now: { path: string; settle<T>(job: () => Promise<T>): Promise<T | undefined> } | null } = { now: null }

const readOrNull = (path: string): Promise<Doc | null> =>
  api.read(path).catch((e) => { if (e instanceof ApiError && e.status === 404) return null; throw e })

/** Un fișier deschis: încărcare, salvare automată, schimbări venite din afară. */
export function useDocument(path: string, optional = false) {
  const { tick, fail } = useVault()
  const [doc, setDoc] = useState<{ text: string; rev: number } | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'failed'>('loading')
  const [turn, again] = useReducer((n: number) => n + 1, 0)
  const [, repaint] = useReducer((n: number) => n + 1, 0)
  const session = useRef<DocSession | null>(null)
  /** Editorul pune aici funcția care îi scoate ultimele taste, încă neraportate. */
  const pull = useRef<(() => void) | null>(null)

  useEffect(() => {
    let live = true
    let mine: DocSession | null = null
    readOrNull(path).then(
      (d) => {
        if (!live) return
        if (!d && !optional && !localStorage.getItem(box(path))) return setStatus('missing')
        const o = DocSession.open(path, d, io, () => live && repaint())
        mine = session.current = o.session
        setDoc({ text: o.text, rev: turn })
        setStatus('ready')
      },
      () => live && setStatus('failed'),
    )
    const flush = () => { pull.current?.(); void mine?.flush(true) }
    const hide = () => { if (document.visibilityState === 'hidden') flush() }
    window.addEventListener('pagehide', flush)
    window.addEventListener('tf:flush', flush)
    document.addEventListener('visibilitychange', hide)
    return () => {
      if (mine) pull.current?.()
      live = false
      void mine?.close()
      if (session.current === mine) session.current = null
      window.removeEventListener('pagehide', flush)
      window.removeEventListener('tf:flush', flush)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [path, optional, turn])

  const first = useRef(tick)
  useEffect(() => {
    if (first.current === tick) return
    first.current = tick
    const s = session.current
    if (!s) { if (status !== 'loading') again(); return }
    pull.current?.()
    s.remote(() => readOrNull(path)).then((r) => { if (r === 'take' && session.current === s) { s.drop(); again() } }, () => {})
  }, [tick, path, status])

  /** Salvează tot, apoi face o operație asupra fișierului (redenumire, ștergere). */
  const settle = useCallback(async <T,>(job: () => Promise<T>): Promise<T | undefined> => {
    const s = session.current
    pull.current?.()
    await s?.flush()
    if (s && s.state !== 'saved') { fail(new Error(t('Salvează întâi notița, apoi încearcă din nou.', 'Save the note first, then try again.'))); return }
    try {
      const out = await job()
      s?.drop()
      return out
    } catch (e) { fail(e) }
  }, [fail])

  useEffect(() => {
    const me = { path, settle }
    opened.now = me
    return () => { if (opened.now === me) opened.now = null }
  }, [path, settle])

  const keepBoth = useCallback(async (kind: 'note' | 'board', name: string) => {
    const s = session.current
    if (!s) return
    pull.current?.()
    const text = s.text ?? ''
    for (let i = 1; i < 50; i++) {
      try {
        await api.create(kind, `${name} (${t('varianta mea', 'my version')}${i > 1 ? ' ' + i : ''})`, text, dirOf(path))
        s.drop()
        return again()
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 409)) return fail(e)
      }
    }
  }, [fail, path])

  return { doc, status, session, pull, settle, keepBoth, state: session.current?.state ?? 'saved', gone: session.current?.state === 'conflict' && !session.current.other }
}
export type OpenDocument = ReturnType<typeof useDocument>
