import { type Lang, pick } from '../../../core/lang'
import { creier as creierEn } from './en/ce-e-al-doilea-creier'
import { uitare as uitareEn } from './en/de-ce-uitam'
import { desen as desenEn } from './en/gandit-prin-desen'
import { legaturi as legaturiEn } from './en/legaturi'
import { llmWiki as llmWikiEn } from './en/llm-wiki'
import { localCloud as localCloudEn } from './en/local-cloud'
import { mcp as mcpEn } from './en/mcp'
import { zi as ziEn } from './en/pagina-zilei'
import { zettelkasten as zettelkastenEn } from './en/zettelkasten'
import { creier } from './ce-e-al-doilea-creier'
import { uitare } from './de-ce-uitam'
import { desen } from './gandit-prin-desen'
import { legaturi } from './legaturi'
import { llmWiki } from './llm-wiki'
import { localCloud } from './local-cloud'
import { mcp } from './mcp'
import { zi } from './pagina-zilei'
import { CITED } from './sources'
import type { Article } from './types'
import { zettelkasten } from './zettelkasten'

/** Articolele, în ordinea din blog. Unul nou: un fișier aici, traducerea lui în `en/`, un desen în `../art-continut.tsx` și câte un rând în liste. Vezi docs/seo.md. */
const RO = [llmWiki, mcp, localCloud, creier, zi, legaturi, zettelkasten, uitare, desen]
const EN = [llmWikiEn, mcpEn, localCloudEn, creierEn, ziEn, legaturiEn, zettelkastenEn, uitareEn, desenEn]
export const ARTICLES: Record<'ro' | 'en', Article[]> = { ro: RO, en: EN }
/** Articolele în limba cerută. Celelalte limbi pornesc de la engleză și îi păstrează adresele. */
export const articles = (l: Lang): Article[] => (l === 'ro' || l === 'en' ? ARTICLES[l] : EN.map((a) => ({ ...pick(l)(a, a), sources: a.sources, next: a.next })))
export const article = (key: string, l: Lang) => articles(l).find((a) => a.key === key)
export const SOURCES_OF = (a: Article, l: Lang) => a.sources.map((id) => {
  const s = CITED[id]
  return { id, ...s, where: typeof s.where === 'string' ? s.where : pick(l)<string>(s.where[0], s.where[1]) }
})
/** Temele blogului, în ordinea din pagină. */
export const TOPICS = { asistent: ['Cu asistentul tău AI', 'With your AI assistant'], metode: ['Cum îți iei notițe', 'How to take notes'], memorie: ['Cum ții minte', 'How memory works'] } as const
export const topic = (key: Article['topic'], l: Lang) => pick(l)<string>(TOPICS[key][0], TOPICS[key][1])
export type { Article }
