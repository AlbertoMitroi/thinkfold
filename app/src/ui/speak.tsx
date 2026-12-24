'use client'
import type { ReactNode } from 'react'
import { type Dict, type Lang, learn, speak } from '../core/lang'

/** Componentele din browser au copia lor de `lang.ts`, și pe server: limba le-o dăm înainte să se deseneze. */
export function Speak({ lang, dict, children }: { lang: Lang; dict?: Dict; children: ReactNode }) {
  if (dict) learn(lang, dict)
  speak(lang)
  return children
}
