'use client'
import type { ReactNode } from 'react'
import { type Lang, speak } from '../core/lang'

/** Componentele din browser au copia lor de `lang.ts`, și pe server: limba le-o dăm înainte să se deseneze. */
export function Speak({ lang, children }: { lang: Lang; children: ReactNode }) {
  speak(lang)
  return children
}
