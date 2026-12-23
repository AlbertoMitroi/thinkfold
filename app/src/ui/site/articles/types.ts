import type { DrawingId } from '../art-continut'
import type { Block } from '../rich'
import type { CitedId } from './sources'

export type Article = {
  /** Același în ambele limbi: leagă articolul de desenul și de traducerea lui. */
  key: DrawingId
  slug: string
  topic: 'asistent' | 'metode' | 'memorie'
  /** Numele scurt, pentru firul de navigare. */
  name: string
  title: string
  description: string
  date: string
  updated?: string
  /** Răspunsul, în primul paragraf. Apare și în llms.txt. */
  answer: string
  body: Block[]
  /** Sursele citate în text cu `[...](#id)`, în ordinea din listă. */
  sources: CitedId[]
  /** Cheile articolelor de citit mai departe. */
  next: DrawingId[]
}
