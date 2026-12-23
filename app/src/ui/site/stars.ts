import { cache } from 'react'
import { REPO } from '../public'

/** Câte stele are depozitul, citit o dată, când se construiește site-ul pe Vercel. Pe calculatorul nostru nu cerem nimic nimănui. Sub zece nu spune nimic, deci nu apare. */
export const stars = cache(async (): Promise<number | null> => {
  if (!process.env.VERCEL) return null
  try {
    const res = await fetch(REPO.replace('github.com', 'api.github.com/repos'), { signal: AbortSignal.timeout(5000) })
    const n = res.ok ? (await res.json()).stargazers_count : 0
    return n >= 10 ? n : null
  } catch { return null }
})
