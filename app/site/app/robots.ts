import type { MetadataRoute } from 'next'
import { SITE } from '../../src/ui/public'

/** Motoarele AI, cu numele din paginile lor oficiale, verificate pe 2026-12-23. Le lăsăm pe toate: și la căutare, și la învățat. */
const AI = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended']

export const dynamic = 'force-static'
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/' }, { userAgent: AI, allow: ['/', '/install.md', '/ro/install.md', '/llms.txt', '/llms-full.txt'] }], sitemap: SITE + '/sitemap.xml' }
}
