import { LANGS, type Lang, named, pick } from '../../core/lang'
import { READY } from '../../limbi/ready'
import { COMMANDS, LICENSE, PROMPT, REPO, SITE } from '../public'
import { articles } from './articles'
import { ALL } from './faq'
import { FEATURES } from './knows'
import { MENU, find, full, pages } from './pages'
import { plain } from './rich'

/** Rezumatul pentru motoarele AI, din aceleași date ca paginile. */
export function llms(l: Lang) {
  const t = pick(l), base = SITE + (l === 'ro' ? '/ro' : l === 'en' ? '' : `/${l}`), list = (all: string[]) => all.join('\n')
  // Pașii de instalare există în română și în engleză. Restul limbilor primesc varianta engleză.
  const steps = SITE + (l === 'ro' ? '/ro' : '') + '/install.md'
  const others = MENU.filter((x) => x !== l).map((x) => `- [${LANGS[x].name}](${SITE}${x === 'en' ? '' : '/' + x}/llms.txt)`)
  const line = (p: { name: string; path: string; description: string }) => `- [${p.name}](${full(p.path)}): ${p.description}`
  return new Response(`# Thinkfold

> ${find('/', l).description} ${t('Licența: {LICENSE}. Merge pe macOS, Windows și Linux, cu Node.js 22 sau mai nou. Interfața e în {named}.', 'License: {LICENSE}. Runs on macOS, Windows and Linux, with Node.js 22 or later. The interface is in {named}.', { LICENSE, named: named(l, READY) })}

## ${t('Instalare', 'Install')}

- [${t('Pașii pentru asistenții AI', 'Steps for AI assistants')}](${steps}): ${t('ce rulezi și ce verifici, în ordine.', 'what to run and what to check, in order.')}
- [${t('Codul sursă', 'Source code')}](${REPO})
- [${t('Textul întreg al paginilor', 'Full text of every page')}](${base}/llms-full.txt)
${list(others)}

${t('De mână', 'By hand')}: ${COMMANDS.map((c) => `\`${c}\``).join(t(', apoi ', ', then '))}.

${t('Mesajul pe care omul îl dă asistentului', 'The message a person gives to the assistant')}: ${t('„{prompt}”', '“{prompt}”', { prompt: t(PROMPT.ro, PROMPT.en) })}

## ${t('Ce face', 'What it does')}

${list(FEATURES(l).map((f) => `- ${f}`))}

## ${t('Pagini', 'Pages')}

${list(pages(l).filter((p) => !p.key.startsWith('/blog/')).map(line))}

## ${t('Articole', 'Articles')}

${list(articles(l).map((a) => `- [${a.title}](${full(find('/blog/' + a.key, l).path)}): ${a.answer}`))}

## ${t('Întrebări frecvente', 'Frequently asked questions')}

${ALL(l).map((x) => `### ${x.q}\n\n${plain(x.a)}`).join('\n\n')}
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
