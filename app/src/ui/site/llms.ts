import { type Lang, pick } from '../../core/lang'
import { COMMANDS, LICENSE, PROMPT, REPO, SITE } from '../public'
import { ARTICLES } from './articles'
import { ALL } from './faq'
import { FEATURES } from './knows'
import { PAGES, find, full } from './pages'
import { plain } from './rich'

/** Rezumatul pentru motoarele AI, din aceleași date ca paginile. */
export function llms(l: Lang) {
  const t = pick(l), base = SITE + t('/ro', ''), list = (all: string[]) => all.join('\n')
  const line = (p: { name: string; path: string; description: string }) => `- [${p.name}](${full(p.path)}): ${p.description}`
  return new Response(`# Thinkfold

> ${find('/', l).description} ${t(`Licența: ${LICENSE}. Merge pe macOS, Windows și Linux, cu Node.js 22 sau mai nou. Interfața e în română și în engleză.`, `License: ${LICENSE}. Runs on macOS, Windows and Linux, with Node.js 22 or later. The interface is in English and Romanian.`)}

## ${t('Instalare', 'Install')}

- [${t('Pașii pentru asistenții AI', 'Steps for AI assistants')}](${base}/install.md): ${t('ce rulezi și ce verifici, în ordine.', 'what to run and what to check, in order.')}
- [${t('Codul sursă', 'Source code')}](${REPO})
- [${t('Textul întreg al paginilor', 'Full text of every page')}](${base}/llms-full.txt)
- [${t('In English', 'În română')}](${SITE}${t('', '/ro')}/llms.txt)

${t('De mână', 'By hand')}: ${COMMANDS.map((c) => `\`${c}\``).join(t(', apoi ', ', then '))}.

${t('Mesajul pe care omul îl dă asistentului', 'The message a person gives to the assistant')}: ${t(`„${PROMPT.ro}”`, `“${PROMPT.en}”`)}

## ${t('Ce face', 'What it does')}

${list(FEATURES(l).map((f) => `- ${f}`))}

## ${t('Pagini', 'Pages')}

${list(PAGES[l].filter((p) => !p.key.startsWith('/blog/')).map(line))}

## ${t('Articole', 'Articles')}

${list(ARTICLES[l].map((a) => `- [${a.title}](${full(find('/blog/' + a.key, l).path)}): ${a.answer}`))}

## ${t('Întrebări frecvente', 'Frequently asked questions')}

${ALL(l).map((x) => `### ${x.q}\n\n${plain(x.a)}`).join('\n\n')}
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
