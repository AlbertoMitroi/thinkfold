import { t } from './lang'

/** De unde poate porni o notiță nouă. O notiță cu eticheta #șablon devine și ea șablon. */
/** Numele și textul se citesc abia când sunt cerute, în limba de atunci. */
const lazy = (name: () => string, text: () => string) => ({ get name() { return name() }, get text() { return text() } })
export const TEMPLATES: { name: string; text: string }[] = [
  lazy(() => t('Proiect', 'Project'), () => t('## Ce vreau să iasă\n\n\n## Pași\n\n- [ ] \n\n## Idei și legături\n\n', '## What I want to get\n\n\n## Steps\n\n- [ ] \n\n## Ideas and links\n\n')),
  lazy(() => t('Întâlnire', 'Meeting'), () => t('**Când:** {{data}}\n**Cu cine:** \n\n## Ce s-a discutat\n\n- \n\n## Ce s-a hotărât\n\n- \n\n## Ce urmează\n\n- [ ] \n', '**When:** {{date}}\n**With:** \n\n## What we talked about\n\n- \n\n## What we decided\n\n- \n\n## Next\n\n- [ ] \n')),
  lazy(() => t('Ce am citit', 'Something I read'), () => t('**Autor:** \n\n## Ideea, cu cuvintele mele\n\n\n## Citate\n\n> \n\n## La ce mă duce cu gândul\n\n- \n', '**Author:** \n\n## The idea, in my own words\n\n\n## Quotes\n\n> \n\n## What it makes me think of\n\n- \n')),
  lazy(() => t('Săptămâna mea', 'My week'), () => t('## Ce a mers bine\n\n- \n\n## Ce m-a ținut pe loc\n\n- \n\n## Săptămâna viitoare\n\n- [ ] \n', '## What went well\n\n- \n\n## What held me back\n\n- \n\n## Next week\n\n- [ ] \n')),
]

/** `{{data}}` și `{{titlu}}` (sau `{{date}}` și `{{title}}`) se completează singure; eticheta de șablon nu trece mai departe. */
export const fill = (text: string, name: string, date: string) =>
  text.replace(/\{\{(data|date)\}\}/g, () => date).replace(/\{\{(titlu|title)\}\}/g, () => name).replace(/(^|\s)#([șs]ablon|template)(?![\p{L}\p{M}\p{N}_/-])/gu, '$1').trimStart()
