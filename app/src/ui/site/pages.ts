import type { Metadata } from 'next'
import { CODES, LANGS, type Lang, pick, render } from '../../core/lang'
import { READY } from '../../limbi/ready'
import { PATHS, TEXT } from '../history/text'
import { LICENSE, SITE } from '../public'
import { ARTICLES } from './articles'

/** Toate paginile publice, în toate limbile. De aici își iau datele titlurile, sitemap-ul, llms.txt și RSS-ul. */
export type PageInfo = {
  key: Key
  path: string
  lang: Lang
  /** Numele scurt, pentru firul de navigare și llms.txt. */
  name: string
  title: string
  description: string
  /** Ultima schimbare de conținut. Ajunge în sitemap ca `lastmod`. */
  date: string
  /** Numele imaginii de distribuire, din `site/public/og`. */
  image: string
}
/** Numele unei pagini în cod: adresa ei românească, fără `/ro`. */
export type Key = `/${string}`
type Words = [path: string, name: string, title: string, description: string]

const DATE = '2026-12-23'
const both = (key: Key, ro: [name: string, title: string, description: string], en: Words, date = DATE): [Key, Record<'ro' | 'en', Words>, string] =>
  [key, { ro: [key === '/' ? '/ro' : '/ro' + key, ...ro], en }, date]

const LIST: [Key, Partial<Record<'ro' | 'en', Words>>, string][] = [
  both('/', ['Acasă', 'Thinkfold: notițele tale și memoria AI, într-o singură aplicație', 'Un al doilea creier, pe calculatorul tău: scrii și desenezi în fișiere obișnuite, iar asistenții AI caută și notează tot acolo. Gratuit, open source, fără cont.'],
    ['/', 'Home', 'Thinkfold: your notes and your AI’s memory, in one app', 'A second brain on your own computer: you write and draw in ordinary files, and your AI assistants search and take notes there too. Free, open source, no account.']),
  both('/instalare', ['Instalare', 'Cum instalezi Thinkfold pe macOS, Windows și Linux', 'Trimiți un mesaj asistentului tău AI sau scrii două comenzi în terminal. Vezi ce face instalarea, cum actualizezi și cum dezinstalezi.'],
    ['/install', 'Install', 'How to install Thinkfold on macOS, Windows and Linux', 'Send one message to your AI assistant or type two commands in a terminal. See what the install does, how to update and how to uninstall.']),
  both('/functii', ['Funcții', 'Ce poți face în Thinkfold: notițe, planșe, hartă', 'Notezi repede, legi notițe, desenezi planșe, vezi totul pe o hartă, ții dosare și o listă de făcut, cauți, aduci și exporți. Toate funcțiile, pe rând.'],
    ['/features', 'Features', 'What you can do in Thinkfold: notes, boards, a map', 'Write quick notes, link them, draw boards, see it all on a map, keep folders and a to-do list, search, import and export. Every feature, one by one.']),
  both('/asistenti', ['Asistenți AI', 'Conectează Claude, Codex sau Cursor la notițele tale', 'Cum conectezi Thinkfold la Claude Code, Codex, Cursor, OpenCode și alți asistenți AI, prin MCP. Ce pot face cu notițele tale și ce nu.'],
    ['/assistants', 'AI assistants', 'Connect Claude, Codex or Cursor to your notes', 'How to connect Thinkfold to Claude Code, Codex, Cursor, OpenCode and other AI assistants, over MCP. What they can do with your notes and what they can’t.']),
  both('/documente', ['Documente', 'Fă un wiki din documentele tale: PDF și Word cu AI', 'Aduci PDF, Word sau PowerPoint, iar Claude, Codex sau un model de pe calculatorul tău scrie din ele pagini legate. Vezi unde ajunge textul și cum anulezi.'],
    ['/documents', 'Documents', 'Make a wiki from your documents: PDF and Word with AI', 'Add PDF, Word or PowerPoint files, and Claude, Codex or a model on your computer turns them into linked pages. See where the text goes and how to undo.']),
  both('/telefon', ['Telefon', 'Notițele de pe calculator, pe telefon, prin Tailscale', 'Deschizi pe telefon notițele de pe calculator, de oriunde, printr-o conexiune criptată. Pașii cu Tailscale și ce trebuie să știi înainte să începi.'],
    ['/phone', 'Phone', 'Your computer’s notes on your phone, through Tailscale', 'Open the notes on your computer from your phone, wherever you are, over an encrypted connection. The steps with Tailscale and what to know first.']),
  both('/firme', ['Pentru firme', 'Thinkfold la serviciu: licență, date și reguli IT', 'Ce trebuie să știe o firmă înainte să instaleze Thinkfold: licența, unde stau datele, ce reguli poate pune IT-ul, ce rămâne în jurnal și ce nu oferim.'],
    ['/companies', 'For companies', 'Thinkfold at work: license, data and IT policies', 'What a company should know before it installs Thinkfold: the license, where the data is, which rules IT can set, what is logged and what we don’t offer.']),
  both('/securitate', ['Securitate', 'Securitate: cine îți poate vedea notițele · Thinkfold', 'Notițele stau pe calculatorul tău, iar aplicația nu ne trimite nimic. Ce vede un asistent AI, ce nu criptăm și cum raportezi o problemă de securitate.'],
    ['/security', 'Security', 'Security: who can see your notes · Thinkfold', 'Your notes stay on your computer, and the app sends us nothing. What an AI assistant sees, what we don’t encrypt and how to report a security problem.']),
  both('/comparatie', ['Comparație', 'Thinkfold, Obsidian sau Notion? Ce alegi și când', 'Unde stau notițele, cât costă, cum merg pe telefon, cu AI și când lucrezi cu alții. Rând cu rând, cu surse oficiale, și unde ceilalți sunt mai buni.'],
    ['/compare', 'Compare', 'Thinkfold, Obsidian or Notion? Which one to choose', 'Where your notes are, what each costs, how it works on a phone, with AI and with other people. Line by line, with official sources, and where others win.']),
  both('/intrebari', ['Întrebări', 'Întrebări frecvente despre Thinkfold', 'Ce e Thinkfold, cum se instalează, cu ce asistenți AI merge, cine îți vede notițele și cum pleci cu ele când vrei. Răspunsuri scurte.'],
    ['/faq', 'Questions', 'Frequently asked questions about Thinkfold', 'What Thinkfold is, how to install it, which AI assistants it works with, who sees your notes and how to leave with them whenever you want. Short answers.']),
  both('/ajutor', ['Ajutor', 'Ajutor Thinkfold: ghid, scurtături și comenzi', 'Cum pornești, cum scrii, legi și desenezi. Scurtături de la tastatură, semne Markdown, comenzi de terminal, import, export și ce faci când ceva nu merge.'],
    ['/help', 'Help', 'Thinkfold help: guide, shortcuts and commands', 'How to start, write, link and draw. Keyboard shortcuts, Markdown marks, terminal commands, import, export and what to do when something doesn’t work.']),
  both('/despre', ['Despre', 'Despre Thinkfold: de ce există și ce poate azi', 'De ce există Thinkfold, după ce reguli îl construim, ce poți face cu el azi și ce nu are încă.'],
    ['/about', 'About', 'About Thinkfold: why it exists and what it does today', 'Why Thinkfold exists, the rules we follow when we build it, what you can do with it today and what it doesn’t have yet.']),
  both('/blog', ['Blog', 'Blog despre notițe, memorie și AI · Thinkfold', 'Articole scurte, pe înțelesul tuturor: ce e un al doilea creier, de ce uităm, cum faci ordine în notițe și ce e MCP. Fiecare cu sursele lui.'],
    ['/blog', 'Blog', 'Blog about notes, memory and AI · Thinkfold', 'Short articles in plain words: what a second brain is, why we forget, how to organize your notes and what MCP is. Each one lists its sources.']),
  ...ARTICLES.ro.map((a): (typeof LIST)[number] => {
    const en = ARTICLES.en.find((x) => x.key === a.key)
    const words = (x: typeof a, base: string): Words => [base + x.slug, x.name, x.title, x.description]
    return [`/blog/${a.slug}`, { ro: words(a, '/ro/blog/'), ...(en && { en: words(en, '/blog/') }) }, a.updated ?? a.date]
  }),
  ['/second-brain', { ro: [PATHS.ro, 'Istoria celui de-al doilea creier', TEXT.ro.meta.title, TEXT.ro.meta.description], en: [PATHS.en, 'The history of the second brain', TEXT.en.meta.title, TEXT.en.meta.description] }, DATE],
  both('/licenta', ['Licență', `Licența ${LICENSE}, pe înțelesul tuturor · Thinkfold`, 'Ce ai voie să faci cu Thinkfold și cu codul lui, ce trebuie să păstrezi când îl dai mai departe și ce nu promite licența. Notițele rămân ale tale.'],
    ['/license', 'License', `The ${LICENSE} license in plain words · Thinkfold`, 'What you may do with Thinkfold and its code, what you must keep when you pass it on and what the license doesn’t promise. Your notes stay yours.']),
  both('/confidentialitate', ['Confidențialitate', 'Confidențialitate: ce date adunăm (niciuna) · Thinkfold', 'Aplicația nu ne trimite nimic și nu cere cont. Site-ul ține minte doar limba aleasă. Ce văd totuși Vercel, GitHub, npm, Tailscale și asistentul tău AI.'],
    ['/privacy', 'Privacy', 'Privacy: what data we collect (none) · Thinkfold', 'The app sends us nothing and needs no account. The site only remembers your language. What Vercel, GitHub, npm, Tailscale and your AI assistant still see.']),
  both('/contact', ['Contact', 'Contact: probleme, idei și securitate · Thinkfold', 'Unde ne spui că ceva nu merge, unde propui o idee, cum ne scrii în privat despre o problemă de securitate și ce să nu pui niciodată într-un mesaj public.'],
    ['/contact', 'Contact', 'Contact: problems, ideas and security · Thinkfold', 'Where to tell us something doesn’t work or suggest an idea, how to report a security problem in private and what never to put in a public message.']),
]

/** Limbile din meniu, sitemap și `hreflang`. */
export const MENU: Lang[] = READY
/** Română și engleza au rutele lor. Celelalte se construiesc sub `/<cod>/`, plus cele cerute cu `THINKFOLD_LIMBI`. */
export const MORE: Lang[] = ([...CODES, 'xx'] as Lang[]).filter((c) => c !== 'ro' && c !== 'en' && (MENU.includes(c) || process.env.THINKFOLD_LIMBI?.split(',').includes(c)))

type Row = (typeof LIST)[number]
/** Româna are adresele ei. Celelalte limbi pornesc de la engleză, sub `/<cod>`. */
const side = (l: Lang) => (l === 'ro' ? 'ro' : 'en')
const under = (path: string, l: Lang) => (l === 'ro' || l === 'en' ? path : `/${l}${path === '/' ? '' : path}`)
function row(key: string, l: Lang): Row {
  const found = LIST.find(([k, words]) => k === key && words[side(l)])
  if (!found) throw new Error(`Nu există pagina ${key} în ${l}.`)
  return found
}
export const pathOf = (key: Key, l: Lang) => under(row(key, l)[1][side(l)]![0], l)

function page([key, words, date]: Row, l: Lang): PageInfo {
  const [path, ...texts] = words[side(l)]!
  const [name, title, description] = render(l, texts)
  const slug = path.replace(l === 'ro' ? /^\/ro\/?/ : /^\//, '').replaceAll('/', '-')
  return { key, lang: l, path: under(path, l), name, title, description, date, image: `${l}-${slug || (l === 'ro' ? 'acasa' : 'home')}` }
}
export const find = (key: string, l: Lang) => page(row(key, l), l)
export const pages = (l: Lang) => LIST.filter(([, words]) => words[side(l)]).map((r) => page(r, l))
/** Aceeași pagină în altă limbă, sau prima pagină a ei. */
export const twin = (key: string, l: Lang) => pathOf(LIST.some(([k]) => k === key) ? (key as Key) : '/', l)
export const image = (p: PageInfo) => `/og/${p.image}.jpg`
export const full = (path: string) => SITE + (path === '/' ? '' : path)
export const hreflang = (l: Lang) => (l === 'zh' ? 'zh-Hans' : LANGS[l].tag === 'en-XA' ? 'en-XA' : l)
/** Variantele de limbă ale unei pagini, pentru motoarele de căutare. */
export function langs(key: string): Record<string, string> {
  const all = MENU.filter((l) => LIST.some(([k, words]) => k === key && words[side(l)]))
  return all.length > 1 ? { ...Object.fromEntries(all.map((l) => [hreflang(l), full(pathOf(key as Key, l))])), 'x-default': full(pathOf(key as Key, 'en')) } : {}
}

/** Antetul unei pagini: titlu, descriere, adresă canonică, limbi și imagine de distribuire. */
export function meta(key: Key, l: Lang, more: Metadata = {}): Metadata {
  const p = find(key, l)
  const pic = [{ url: image(p), width: 1200, height: 630, alt: pick(l)('{title}, cu un desen de mână', '{title}, drawn by hand', { title: p.title }) }]
  const locale = l === 'en' ? 'en_US' : LANGS[l].locale.replace('-', '_')
  return {
    title: { absolute: p.title },
    description: p.description,
    ...more,
    alternates: { canonical: p.path, languages: langs(key), ...(key.startsWith('/blog') && { types: { 'application/rss+xml': find('/blog', l).path + '/rss.xml' } }), ...more.alternates },
    openGraph: { type: 'website', title: p.title, description: p.description, url: p.path, siteName: 'Thinkfold', locale, images: pic, ...more.openGraph },
    twitter: { card: 'summary_large_image', title: p.title, description: p.description, images: pic },
  }
}
